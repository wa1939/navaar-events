import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useEventDay } from '@/hooks/useEventDay';
import { formatEventDate } from '@/lib/event-day';
import { EVENT, ORGANIZER } from '@/config/app';
import AgendaBadge from '@/components/AgendaBadge';
import RatingWidget from '@/components/RatingWidget';
import PrimaryNav from '@/components/BottomNav';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { BrandLockup } from '@/components/BrandMark';
import { QRCodeSVG } from 'qrcode.react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  QrCode, Bell, LogOut, MapPin, BookOpen, Ticket, Menu, Sun, Moon, Cloud, CloudRain, CloudDrizzle, CloudSnow, CloudLightning, CloudFog, CloudSun, CloudMoon,
  AlertTriangle, Shirt, UtensilsCrossed, Trophy, Star, ListChecks, CalendarRange, DoorOpen, Gift, Camera, ChevronRight, Sparkles,
} from 'lucide-react';

type Item = Tables<'schedule_items'>;
type T = (ar: string, en: string) => string;

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekdayIn = (iso: string, lang: 'ar' | 'en') =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
const monthIn = (iso: string, lang: 'ar' | 'en') =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
const clockIn = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(date);
const minutesUntil = (time: string, nowHM: string) => {
  const [h, m] = time.split(':').map(Number);
  const [nh, nm] = nowHM.split(':').map(Number);
  return h * 60 + m - (nh * 60 + nm);
};
/** Start of a calendar date (00:00) in an IANA zone, as an instant — used for the before-event countdown. */
const zonedStartOfDay = (iso: string, timeZone: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  const want = Date.UTC(y, m - 1, d);
  let guess = want;
  for (let i = 0; i < 2; i += 1) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(guess));
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const asUTC = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
    guess -= asUTC - want;
  }
  return new Date(guess);
};

/** Optional venue weather — only rendered when the organiser configured a venue in event_settings. */
type WeatherSettings = { weather_label?: string | null; weather_lat?: number | null; weather_lon?: number | null };
const weatherIcon = (code: number, night: boolean) => {
  if (code === 0) return night ? Moon : Sun;
  if (code === 1 || code === 2) return night ? CloudMoon : CloudSun;
  if (code === 3) return Cloud;
  if (code === 45 || code === 48) return CloudFog;
  if (code >= 51 && code <= 57) return CloudDrizzle;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return CloudRain;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return CloudSnow;
  if (code >= 95) return CloudLightning;
  return Cloud;
};
const weatherText = (code: number, t: T) => {
  if (code === 0) return t('صافٍ', 'Clear');
  if (code === 1 || code === 2) return t('صحو جزئياً', 'Mostly clear');
  if (code === 3) return t('غائم', 'Cloudy');
  if (code === 45 || code === 48) return t('ضباب', 'Fog');
  if (code >= 51 && code <= 57) return t('رذاذ', 'Drizzle');
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return t('ممطر', 'Rain');
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return t('ثلج', 'Snow');
  if (code >= 95) return t('عواصف رعدية', 'Thunderstorm');
  return t('صحو', 'Fair');
};

const VenueWeather: React.FC<{ label: string; lat: number; lon: number; timeZone: string; now: Date }> = ({ label, lat, lon, timeZone, now }) => {
  const { t } = useLanguage();
  const { data } = useQuery({
    queryKey: ['weather', lat, lon, Math.floor(now.getTime() / (15 * 60_000))],
    staleTime: 15 * 60_000,
    queryFn: async () => {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=${encodeURIComponent(timeZone)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('weather fetch failed');
      const j = await res.json();
      return { temp: Math.round(j?.current?.temperature_2m ?? 0), code: Number(j?.current?.weather_code ?? 0) };
    },
  });
  if (!data) return null;
  const hour = Number(clockIn(now, timeZone));
  const Icon = weatherIcon(data.code, hour >= 18 || hour < 6);
  return (
    <div className="inline-flex items-center gap-2 border border-ink/20 bg-paper-card px-3 py-2 text-sm">
      <Icon className="h-4 w-4 text-rust" aria-hidden="true" />
      <span className="font-display font-bold">{data.temp}°</span>
      <span className="text-ink-muted">{weatherText(data.code, t)} · {label}</span>
    </div>
  );
};

/** Live countdown to the start of Day 1 in the event's calendar (from event_settings / config). */
const Countdown: React.FC<{ target: Date }> = ({ target }) => {
  const { t } = useLanguage();
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target.getTime() - now.getTime());
  const units = [
    { val: Math.floor(diff / 86_400_000), ar: 'يوم', en: 'Days' },
    { val: Math.floor((diff % 86_400_000) / 3_600_000), ar: 'ساعة', en: 'Hrs' },
    { val: Math.floor((diff % 3_600_000) / 60_000), ar: 'دقيقة', en: 'Min' },
    { val: Math.floor((diff % 60_000) / 1000), ar: 'ثانية', en: 'Sec' },
  ];
  return (
    <div className="mt-4 inline-flex flex-wrap items-end gap-4 border border-ink/20 bg-paper-card px-4 py-3 print-block-vermilion" role="timer">
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">{t('العد التنازلي لبداية الفعالية', 'Countdown to the event')}</span>
      {units.map((u) => (
        <span key={u.en} className="flex flex-col items-center">
          <span className="font-display text-2xl font-black leading-none tabular-nums">{String(u.val).padStart(2, '0')}</span>
          <span className="text-[10px] text-ink-muted">{t(u.ar, u.en)}</span>
        </span>
      ))}
    </div>
  );
};

const QuickAction: React.FC<{ onClick: () => void; Icon: React.ComponentType<{ className?: string }>; ar: string; en: string; accent?: boolean }> = ({ onClick, Icon, ar, en, accent }) => {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 p-4 text-start transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${accent ? 'bg-vermilion text-ink print-block' : 'bg-card border border-ink/15'}`}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="text-sm font-bold">{t(ar, en)}</span>
    </button>
  );
};

/** The day board: live programme for the chosen day, agenda / full-day toggle, what is up next, pending actions, quick actions. */
const HomePage: React.FC = () => {
  const { t, lang, dir } = useLanguage();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const today = useEventDay();
  const [now, setNow] = React.useState(() => new Date());
  const [qrOpen, setQrOpen] = React.useState(false);
  const [picked, setPicked] = React.useState<number | null>(null);
  const [view, setView] = React.useState<'saved' | 'day'>('saved');

  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const { data: profile } = useQuery({
    queryKey: ['my_profile', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', user!.id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: eventSettings } = useQuery({
    queryKey: ['event_settings_home'],
    queryFn: async () => {
      const { data, error } = await supabase.from('event_settings').select('*').limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const venue = (eventSettings ?? null) as unknown as WeatherSettings | null;

  // Every active session — the board filters by day and by what the guest saved.
  const { data: allItems } = useQuery({
    queryKey: ['all_schedule_for_next_action'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedule_items')
        .select('*')
        .eq('is_active', true)
        .order('day_num')
        .order('time');
      if (error) throw error;
      return data;
    },
  });

  const { data: goingRows } = useQuery({
    queryKey: ['home_glance_going', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guest_activity_status')
        .select('schedule_item_id, status, schedule_items!inner(id, day_num, is_active)')
        .eq('user_id', user!.id)
        .eq('status', 'going');
      if (error) throw error;
      return data;
    },
  });

  const { data: competitionRows } = useQuery({
    queryKey: ['home_glance_tournaments', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tournament_registrations')
        .select('schedule_item_id, schedule_items!inner(id, day_num, is_active)')
        .eq('user_id', user!.id);
      if (error) throw error;
      return data;
    },
  });

  const savedIds = React.useMemo(
    () => new Set([...(goingRows ?? []).map((r) => r.schedule_item_id), ...(competitionRows ?? []).map((r) => r.schedule_item_id)]),
    [goingRows, competitionRows],
  );

  // Inbox: latest notifications + what this user has read → unread count and important previews.
  const { data: notifications } = useQuery({
    queryKey: ['home_notifications'],
    queryFn: async () => {
      const { data, error } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(10);
      if (error) throw error;
      return data;
    },
  });
  const { data: reads } = useQuery({
    queryKey: ['my_notification_reads', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('notification_reads').select('notification_id').eq('user_id', user!.id);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.notification_id));
    },
  });
  const unread = notifications?.filter((n) => !reads?.has(n.id)).length ?? 0;
  const highPriority = notifications?.filter((n) => !reads?.has(n.id) && (n.priority === 'high' || n.type === 'alert')) ?? [];

  // Host dress notes — shown when a note applies to the selected day (empty applies_to_days = every day).
  const { data: dressRows } = useQuery({
    queryKey: ['dress_code'],
    queryFn: async () => {
      const { data, error } = await supabase.from('dress_code').select('*').eq('is_enabled', true).order('updated_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Pending actions — dinner reservations, open competitions, marked ("don't miss") sessions.
  const { data: myDinnerReservations } = useQuery({
    queryKey: ['my_dinner_reservations_all', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('restaurant_reservations').select('day_num, meal').eq('user_id', user!.id).eq('meal', 'dinner');
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: openTournaments } = useQuery({
    queryKey: ['open_tournaments_home'],
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('tournaments')
        .select('id, registration_deadline')
        .eq('registration_open', true)
        .or(`registration_deadline.is.null,registration_deadline.gte.${nowIso}`);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: myTournamentParticipations } = useQuery({
    queryKey: ['my_tournament_participations_home', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('tournament_participants').select('tournament_id').eq('user_id', user!.id);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.tournament_id));
    },
  });
  const { data: markedRows } = useQuery({
    queryKey: ['dont_miss_items_home'],
    queryFn: async () => {
      const { data, error } = await supabase.from('schedule_items').select('id, day_num').eq('is_active', true).eq('dont_miss', true);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: myStatusRows } = useQuery({
    queryKey: ['my_activity_statuses_home', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('guest_activity_status').select('schedule_item_id').eq('user_id', user!.id);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.schedule_item_id));
    },
  });
  const { data: mySpace } = useQuery({
    queryKey: ['my_room_inventory_home', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('room_inventory').select('room_number').eq('assigned_to', user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const hasSpace = !!profile?.room_number || !!mySpace?.room_number;

  const total = today.totalDays ?? EVENT.days;
  const startISO = today.dateISO ? addDays(today.dateISO, -(today.dayToShow - 1)) : EVENT.startDate;
  const dayDates = React.useMemo(() => Array.from({ length: total }, (_, i) => addDays(startISO, i)), [startISO, total]);
  const day = picked && picked >= 1 && picked <= total ? picked : today.dayToShow;
  const dateISO = dayDates[day - 1] ?? today.dateISO ?? EVENT.startDate;
  const nowHM = clockIn(now, today.timeZone);
  const hour = Number(nowHM.slice(0, 2));
  const isLiveDay = today.phase === 'during' && day === today.dayToShow;
  const countdownTarget = today.phase === 'before' ? zonedStartOfDay(today.dateISO ?? EVENT.startDate, today.timeZone) : null;

  const dayItems = (allItems ?? [])
    .filter((i): i is Item => !!i && i.is_active && i.day_num === day)
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
  const savedItems = dayItems.filter((i) => savedIds.has(i.id)||i.is_mandatory||i.agenda_class==='mandatory');
  const list = view === 'saved' ? savedItems : dayItems;
  const upNext = isLiveDay ? list.filter((i) => minutesUntil(i.time ?? '00:00', nowHM) >= 0).slice(0, 2) : [];

  const title = (i: Item) => (lang === 'ar' ? i.title_ar || i.title_en : i.title_en || i.title_ar) ?? '';
  const desc = (i: Item) => (lang === 'ar' ? i.desc_ar || i.desc_en : i.desc_en || i.desc_ar) ?? '';
  const firstName = (lang === 'ar' ? profile?.full_name_ar : profile?.full_name_en) ?? '';
  const greeting = hour < 12 ? t('صباح الخير', 'Good morning') : hour < 17 ? t('طاب يومك', 'Good afternoon') : t('مساء الخير', 'Good evening');

  const phaseLine =
    today.phase === 'after'
      ? t('انتهت الفعالية — هذه خطة اليوم الأخير', 'The event has ended — showing the last day')
      : today.phase === 'before'
        ? t('راجع خطتك وتذاكرك قبل البداية', 'Review your plan and passes before the event begins')
        : t('اختر جلساتك، واحفظ ما تنوي حضوره', 'Pick your sessions and save the ones you plan to attend');

  const dressForDay = (dressRows ?? []).filter((d) => (d.text_ar || d.text_en) && ((d.applies_to_days ?? []).length === 0 || (d.applies_to_days ?? []).includes(day)));

  // Days that offer a dinner (from the programme itself) — one reminder per day without a reservation.
  const dinnerDays = Array.from(new Set((allItems ?? []).filter((i) => /dinner|عشاء/i.test(`${i.category ?? ''} ${i.title_en ?? ''} ${i.title_ar ?? ''}`)).map((i) => i.day_num))).sort();
  const reservedDinnerDays = new Set((myDinnerReservations ?? []).map((r) => r.day_num));
  const unregisteredTournaments = (openTournaments ?? []).filter((tn) => !myTournamentParticipations?.has(tn.id));
  const unmarked = (markedRows ?? []).filter((itm) => !myStatusRows?.has(itm.id));

  type PendingAction = { key: string; Icon: React.ComponentType<{ className?: string }>; ar: string; en: string; subAr: string; subEn: string; path: string };
  const pendingActions: PendingAction[] = [];
  if (user && today.phase !== 'after') {
    dinnerDays.filter((d) => !reservedDinnerDays.has(d)).forEach((d) => pendingActions.push({
      key: `dinner-${d}`, Icon: UtensilsCrossed,
      ar: `احجز عشاء اليوم ${d}`, en: `Reserve dinner for Day ${d}`,
      subAr: 'اختر مطعمك قبل امتلاء المقاعد', subEn: 'Pick your restaurant before seats fill up', path: '/restaurants',
    }));
    if (unregisteredTournaments.length > 0) pendingActions.push({
      key: 'tournaments', Icon: Trophy,
      ar: `سجل في المسابقات (${unregisteredTournaments.length})`, en: `Register for competitions (${unregisteredTournaments.length})`,
      subAr: 'التسجيل ما زال مفتوحاً', subEn: 'Registration is still open', path: '/schedule?tab=tournaments',
    });
    if (unmarked.length > 0) pendingActions.push({
      key: 'dont-miss', Icon: Star,
      ar: `حدّد رأيك في جلسات مختارة (${unmarked.length})`, en: `Mark interest on picked sessions (${unmarked.length})`,
      subAr: 'مهتم / سأحضر / لن أحضر', subEn: 'Interested / Going / Not going', path: '/schedule',
    });
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-paper pb-24 text-ink md:pb-12" dir={dir}>
      {/* Masthead */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 pt-5 md:px-10">
        <BrandLockup className="h-7" />
        <div className="flex items-center gap-1.5">
          <LanguageSwitcher />
          <button type="button" onClick={() => navigate('/notifications')} aria-label={t('الإشعارات', 'Notifications')} className="relative border border-ink/20 bg-paper-card p-2 hover:border-ink/50">
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unread > 0 && (
              <span className="absolute -top-1.5 -end-1.5 flex h-4 min-w-4 items-center justify-center bg-vermilion px-1 text-[10px] font-bold text-ink">{unread}</span>
            )}
          </button>
          <button type="button" onClick={handleSignOut} aria-label={t('تسجيل الخروج', 'Sign out')} className="border border-ink/20 bg-paper-card p-2 hover:border-ink/50">
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Editorial headline: the day as a date */}
      <section className="mx-auto max-w-6xl px-5 mt-6 md:px-10 md:mt-10">
        <div className="grid gap-6 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              <span className="inline-block h-[3px] w-6 bg-vermilion" aria-hidden="true" />
              {t(`اليوم ${day} من ${total}`, `Day ${day} of ${total}`)} · {EVENT.name[lang]}
            </p>
            <div className="mt-3 flex items-baseline gap-3 leading-none select-none" aria-hidden="true">
              <span className="font-display text-[88px] font-black leading-[0.8] md:text-[152px]">{Number(dateISO.slice(8, 10))}</span>
              <span className="flex flex-col gap-1 pb-2">
                <span className="text-sm font-bold uppercase tracking-[0.2em] text-rust md:text-xl">{monthIn(dateISO, lang)}</span>
                <span className="text-sm text-ink-soft md:text-lg">{weekdayIn(dateISO, lang)} · {dateISO.slice(0, 4)}</span>
              </span>
            </div>
            <h1 className="font-display mt-4 text-3xl font-extrabold leading-[1.05] md:text-5xl">
              {greeting}{firstName ? `, ${firstName}` : ''}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft md:text-base">{phaseLine}</p>
            {countdownTarget && <Countdown target={countdownTarget} />}
          </div>
          <div className="md:col-span-4 flex flex-col gap-2 md:items-end md:text-end">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">{t('تنظمها', 'Hosted by')}</p>
            <p className="font-semibold">{ORGANIZER.name[lang]}</p>
            {venue && typeof venue.weather_lat === 'number' && typeof venue.weather_lon === 'number' && (
              <VenueWeather label={venue.weather_label ?? ''} lat={venue.weather_lat} lon={venue.weather_lon} timeZone={today.timeZone} now={now} />
            )}
          </div>
        </div>
        <div className="rule mt-6" aria-hidden="true" />
      </section>

      {/* Important alerts — unread high-priority / alert notifications, straight to the inbox */}
      {highPriority.length > 0 && (
        <section className="mx-auto mt-6 max-w-6xl px-5 md:px-10" aria-label={t('تنبيهات مهمة', 'Important alerts')}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">{t('تنبيهات مهمة', 'Important alerts')}</p>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {highPriority.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => navigate('/notifications')}
                className={`flex items-start gap-3 border-2 p-3.5 text-start transition hover:border-ink ${n.type === 'alert' ? 'border-rust/40 bg-rust/10' : 'border-ochre/50 bg-ochre-soft/40'}`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center ${n.type === 'alert' ? 'bg-rust text-paper' : 'bg-ochre text-paper'}`}>
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{t(n.title_ar, n.title_en)}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">{t(n.body_ar || '', n.body_en || '')}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Pending actions — dinner reservations, open competitions, marked sessions */}
      {user && pendingActions.length > 0 && (
        <section className="mx-auto mt-6 max-w-6xl px-5 md:px-10" aria-label={t('مهام معلقة', 'Pending actions')}>
          <div className="border-2 border-ink/15 bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2 font-display text-lg font-extrabold">
                <ListChecks className="h-4 w-4 text-wine" aria-hidden="true" />
                {t('مهام معلقة', 'Pending actions')}
              </span>
              <span className="bg-vermilion px-2 py-0.5 text-[11px] font-bold text-ink">{pendingActions.length}</span>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {pendingActions.map((action) => (
                <button key={action.key} type="button" onClick={() => navigate(action.path)} className="flex items-center gap-3 bg-paper p-3 text-start transition hover:bg-blush">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-wine/10 text-wine">
                    <action.Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold">{t(action.ar, action.en)}</span>
                    <span className="block truncate text-[11px] text-ink-muted">{t(action.subAr, action.subEn)}</span>
                  </span>
                  {dir === 'rtl' ? <ChevronRight className="h-4 w-4 rotate-180 text-ink-muted" aria-hidden="true" /> : <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* My space — reveal prompt until allocated, then the allocation */}
      {user && (
        <section className="mx-auto mt-6 max-w-6xl px-5 md:px-10">
          {hasSpace ? (
            <button type="button" onClick={() => navigate('/room')} className="flex w-full items-center gap-3 border border-ink/15 bg-card p-4 text-start transition hover:border-ink/40">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-ink text-paper">
                <DoorOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex-1">
                <span className="block text-xs text-ink-muted">{t('مكاني', 'My space')}</span>
                <span className="font-display block text-2xl font-black text-wine">{profile?.room_number || mySpace?.room_number}</span>
            </span>
          </button>
          ) : today.phase !== 'after' ? (
            <button type="button" onClick={() => navigate('/room')} className="flex w-full items-center gap-3 border-2 border-ochre/60 bg-card p-4 text-start transition hover:border-ochre">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center bg-ink text-paper">
                <DoorOpen className="h-5 w-5" aria-hidden="true" />
                <span className="absolute -top-1 -end-1 h-3 w-3 bg-vermilion ring-2 ring-card" aria-hidden="true" />
              </span>
              <span className="flex-1">
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <Sparkles className="h-3.5 w-3.5 text-rust" aria-hidden="true" />
                  {t('مكانك محجوز بانتظارك', 'Your space is allocated — reveal it')}
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">{t('اضغط لعرض مقعدك أو مساحتك', 'Tap to see your seat or space')}</span>
              </span>
            </button>
          ) : null}
        </section>
      )}

      {/* Dress notes from the host for the selected day */}
      {dressForDay.map((d) => (
        <section key={d.id} className="mx-auto mt-4 max-w-6xl px-5 md:px-10">
          <div className="flex items-start gap-3 border border-ink/15 bg-card p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-wine/10 text-wine">
              <Shirt className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{t('تعليمات الزي', 'Dress notes')}</p>
              <p className="whitespace-pre-line text-xs leading-relaxed text-ink-soft">{t(d.text_ar || d.text_en, d.text_en || d.text_ar)}</p>
            </div>
          </div>
        </section>
      ))}

      {/* Day switcher + view toggle */}
      <div className="mx-auto mt-6 flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 md:px-10">
        <div role="tablist" aria-label={t('أيام الفعالية', 'Event days')} className="flex gap-1 overflow-x-auto">
          {dayDates.map((iso, i) => {
            const n = i + 1;
            const active = n === day;
            return (
              <button
                key={iso}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPicked(n)}
                className={`border-b-2 px-3 py-2 text-start transition-colors ${active ? 'border-vermilion text-ink' : 'border-transparent text-ink-muted hover:text-ink'}`}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em]">{weekdayIn(iso, lang)}</span>
                <span className="font-display text-lg font-extrabold">{t(`اليوم ${n}`, `Day ${n}`)}</span>
                <span className="block text-[11px]">{formatEventDate(iso, lang)}</span>
              </button>
            );
          })}
        </div>
        <div role="tablist" aria-label={t('طريقة العرض', 'View')} className="flex border border-ink/20 bg-paper-card p-0.5">
          {(['saved', 'day'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 text-xs font-bold transition-colors ${view === v ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'}`}
            >
              {v === 'saved' ? t('خطتي', 'My agenda') : t('كل الجلسات', 'Full day')}
            </button>
          ))}
        </div>
      </div>

      {/* Up next — only while the day is live */}
      {isLiveDay && upNext.length > 0 && (
        <section className="mx-auto mt-6 max-w-6xl px-5 md:px-10" aria-live="polite">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">{t('التالي', 'Up next')}</p>
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            {upNext.map((it, idx) => {
              const m = minutesUntil(it.time ?? '00:00', nowHM);
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => navigate('/today')}
                  className={`p-4 text-start text-paper transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${idx === 0 ? 'bg-ink print-block-vermilion' : 'bg-ink-soft'}`}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-paper/60">{m === 0 ? t('الآن', 'Now') : t(`بعد ${m} دقيقة`, `in ${m} min`)}</p>
                  <p className="font-display mt-1 text-lg font-extrabold leading-tight">{title(it)}</p>
                  <p className="mt-1 text-xs text-paper/70">{it.time}{it.end_time ? ` – ${it.end_time}` : ''}{it.location ? ` · ${it.location}` : ''}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Listing with a time gutter */}
      <section className="mx-auto mt-8 max-w-6xl px-5 md:px-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold">{view === 'saved' ? t('خطتي لهذا اليوم', 'My agenda for this day') : t('كل جلسات هذا اليوم', 'Every session this day')}</h2>
          <span className="text-sm text-ink-muted">{list.length} {t('جلسات', 'sessions')}</span>
        </div>
        {list.length === 0 ? (
          <div className="mt-4 border border-dashed border-ink/30 p-6 text-sm text-ink-soft">
            {view === 'saved' ? t('لم تحفظ أي جلسة لهذا اليوم بعد.', 'Nothing saved for this day yet.') : t('لا جلسات في هذا اليوم.', 'No sessions on this day.')}
            {view === 'saved' && (
              <button type="button" onClick={() => navigate('/schedule')} className="mt-3 block bg-wine px-4 py-2 text-sm font-bold text-paper">
                {t('تصفح البرنامج', 'Browse the programme')}
              </button>
            )}
          </div>
        ) : (
          <ol className="mt-3">
            {list.map((it) => (
              <li key={it.id} className="grid grid-cols-[52px_1px_1fr] gap-3 border-b border-ink/10 py-3 md:grid-cols-[88px_1px_1fr] md:gap-5 md:py-4">
                <div className="pt-0.5 font-display text-base font-bold leading-tight tabular-nums md:text-xl">
                  {it.time}
                  {it.end_time && <span className="block text-[11px] font-medium text-ink-muted md:text-xs">{it.end_time}</span>}
                </div>
                <div className="bg-ink/15" aria-hidden="true" />
                <button type="button" onClick={() => navigate(`/schedule?day=${it.day_num}&tab=${it.tab ?? 'venue'}`)} className="group text-start">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold leading-snug group-hover:text-rust md:text-lg">{title(it)}</span>
                    {savedIds.has(it.id) && <span className="bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-paper">{t('محفوظ', 'Saved')}</span>}
                    {it.dont_miss && <span className="bg-vermilion px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">{t('مختار', 'Pick')}</span>}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                    {it.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{it.location}</span>}
                    {it.category && <span className="uppercase tracking-wider">{it.category}</span>}
                    <AgendaBadge agendaClass={it.agenda_class} />
                  </div>
                  {desc(it) && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{desc(it)}</p>}
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Quick actions + shortcuts */}
      <section className="mx-auto mt-8 grid max-w-6xl grid-cols-2 gap-3 px-5 md:grid-cols-4 md:px-10" aria-label={t('إجراءات سريعة', 'Quick actions')}>
        <QuickAction onClick={() => setQrOpen(true)} Icon={QrCode} ar="رمز الحضور" en="Attendance QR" accent />
        <QuickAction onClick={() => navigate('/schedule')} Icon={BookOpen} ar="البرنامج" en="Programme" />
        <QuickAction onClick={() => navigate('/tickets')} Icon={Ticket} ar="التذاكر" en="Passes" />
        <QuickAction onClick={() => navigate('/more')} Icon={Menu} ar="دليل المكان" en="Directory" />
      </section>
      <section className="mx-auto mt-3 max-w-6xl px-5 md:px-10" aria-label={t('الوصول السريع', 'Shortcuts')}>
        <div className="grid grid-cols-3 gap-2.5 md:grid-cols-6">
          {[
            { Icon: CalendarRange, ar: 'كل الأيام', en: 'All days', path: '/journey' },
            { Icon: Bell, ar: 'الإشعارات', en: 'Alerts', path: '/notifications' },
            { Icon: Trophy, ar: 'المسابقات', en: 'Compete', path: '/schedule?tab=tournaments' },
            { Icon: UtensilsCrossed, ar: 'الطعام والقهوة', en: 'Food & coffee', path: '/restaurants' },
            { Icon: DoorOpen, ar: 'مكاني', en: 'My space', path: '/room' },
            { Icon: Gift, ar: 'المزايا', en: 'Perks', path: '/benefits' },
            { Icon: Camera, ar: 'الصور', en: 'Photos', path: '/memories' },
          ].map((a) => (
            <button key={a.path} type="button" onClick={() => navigate(a.path)} className="flex flex-col items-center gap-1.5 border border-ink/15 bg-card p-3 transition active:scale-95">
              <a.Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-center text-[11px] font-semibold leading-tight">{t(a.ar, a.en)}</span>
            </button>
          ))}
        </div>
      </section>

      {user && now >= new Date(EVENT.ratingOpensAt) && (
        <section className="mx-auto mt-8 max-w-6xl px-5 md:px-10">
          <div className="border border-ink/15 bg-card p-5">
            <p className="font-display text-lg font-extrabold">{t('قيّم الفعالية', 'Rate the event')}</p>
            <p className="mt-0.5 text-xs text-ink-muted">{t('شاركنا انطباعك العام', 'Share your overall impression')}</p>
            <div className="mt-3">
              <RatingWidget targetType="overall" compact />
            </div>
          </div>
        </section>
      )}

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-xs border-ink/20 bg-paper text-ink">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-extrabold">{t('رمز الحضور', 'Attendance QR')}</DialogTitle>
            <DialogDescription>{t('أظهره عند مكتب تسجيل الحضور في أي جلسة', 'Show it at the attendance desk of any session')}</DialogDescription>
          </DialogHeader>
          <div className="bg-white p-4 print-block-vermilion">
            {user && <QRCodeSVG value={JSON.stringify({userId:user.id,type:'navaar-checkin'})} className="h-auto w-full" />}
          </div>
          <p className="text-center text-xs text-ink-muted">{firstName}</p>
        </DialogContent>
      </Dialog>

      <PrimaryNav />
    </div>
  );
};

export default HomePage;
