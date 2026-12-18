import PageHead from '@/components/PageHead';
import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEventDay } from '@/hooks/useEventDay';
import { formatEventDate } from '@/lib/event-day';
import BottomNav from '@/components/BottomNav';
import AgendaBadge from '@/components/AgendaBadge';
import { Clock, MapPin, ChevronLeft, UtensilsCrossed, Check, ChevronRight, ChevronLeft as ChevLeft, Pin, Trophy, Sparkles, CalendarDays } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { personalizeFlightItem } from '@/lib/personalize-flight';

const parseTimeToMinutes = (value?: string | null) => {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const [rawHour = '0', rawMinute = '0'] = value.split(':');
  const hour = Number(rawHour);
  const minute = Number(rawMinute);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return Number.MAX_SAFE_INTEGER;
  return hour * 60 + minute;
};

const formatTime12 = (value?: string | null) => {
  if (!value) return '';
  const [rawHour = '0', rawMinute = '0'] = value.split(':');
  const hour = Number(rawHour);
  const minute = Number(rawMinute);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return value;
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
};

const formatTimeRange = (start?: string | null, end?: string | null) =>
  [formatTime12(start), end ? formatTime12(end) : ''].filter(Boolean).join(' – ');

const normalizeScheduleKey = (itm: any) =>
  `${itm.time || ''}|${itm.end_time || ''}|${(itm.title_ar || itm.title_en || '').trim().toLowerCase()}`;

const TodayPage: React.FC = () => {
  const { t, dir, lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Event day for "now" (event zone, calendar days) — Day 1 before the event, last day after it.
  const today = useEventDay();
  const dayNum = today.dayToShow;

  const { data: items, isLoading } = useQuery({
    queryKey: ['today_items', dayNum],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedule_items')
        .select('*')
        .eq('is_active', true)
        .eq('day_num', dayNum)
        .order('sort_order')
        .order('time');
      if (error) throw error;
      return data;
    },
  });

  const { data: outboundTicket } = useQuery({
    queryKey: ['my_outbound_ticket_today', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('flight_tickets')
        .select('flight_time, flight_date, origin')
        .eq('user_id', user!.id)
        .eq('direction', 'outbound')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const isDinnerDay = dayNum >= 1;

  const { data: myReservation } = useQuery({
    queryKey: ['my_dinner_reservation', user?.id, dayNum],
    enabled: !!user && isDinnerDay,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('restaurant_reservations')
        .select('*, restaurants(name_ar, name_en, zone)')
        .eq('user_id', user!.id)
        .eq('day_num', dayNum)
        .eq('meal', 'dinner')
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  const isDinnerItem = (itm: any) =>
    isDinnerDay && (
      /dining|dinner/i.test(itm.title_en || '') ||
      (itm.title_ar || '').includes('عشاء')
    );

  // Activities the user marked as "going" for today
  const { data: myGoingActivities } = useQuery({
    queryKey: ['my_going_activities_today', user?.id, dayNum],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guest_activity_status')
        .select('schedule_item_id, status, schedule_items!inner(id, title_ar, title_en, time, end_time, location, day_num, is_active, is_mandatory, agenda_class)')
        .eq('user_id', user!.id)
        .eq('status', 'going');
      if (error) throw error;
      return (data || [])
        .map((r: any) => r.schedule_items)
        .filter((s: any) => s && s.is_active && s.day_num === dayNum);
    },
  });

  // Tournament registrations the user signed up for (today)
  const { data: myTournaments } = useQuery({
    queryKey: ['my_tournament_regs_today', user?.id, dayNum],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tournament_registrations')
        .select('schedule_item_id, schedule_items!inner(id, title_ar, title_en, time, end_time, location, day_num, is_active)')
        .eq('user_id', user!.id);
      if (error) throw error;
      return (data || [])
        .map((r: any) => r.schedule_items)
        .filter((s: any) => s && s.is_active && s.day_num === dayNum);
    },
  });


  const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
  const item = { hidden: { opacity: 0, x: dir === 'rtl' ? 15 : -15 }, show: { opacity: 1, x: 0 } };

  return (
    <div className="min-h-screen bg-background pb-24" dir={dir}>
      <PageHead eyebrow={t('يومي','Today')} title={formatEventDate(today.dateISO, lang)} lead={today.phase === 'before' ? t('قبل البداية، إليك خطة اليوم الأول','Preview of the first day') : today.phase === 'after' ? t('انتهت الفعالية، وهذه خطة اليوم الأخير','The event has finished. Here is the final day.') : t(`اليوم ${dayNum}`,`Day ${dayNum}`)}/>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground animate-pulse">{t('جارٍ التحميل...', 'Loading...')}</div>
      ) : (() => {
        const byTime = (a: any, b: any) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time);
        const seenItems = new Set<string>();
        const all = (items || [])
          .map((itm: any) => personalizeFlightItem(itm, outboundTicket))
          .filter((itm: any) => {
            const key = normalizeScheduleKey(itm);
            if (seenItems.has(key)) return false;
            seenItems.add(key);
            return true;
          })
          .sort(byTime);
        const isRequiredItem = (itm: any) => itm.is_mandatory || itm.agenda_class === 'mandatory';

        // Build categorized lists
        type Quick = { id: string; time: string; end_time?: string; title_ar: string; title_en: string; kind: 'mandatory' | 'going' | 'reservation' | 'tournament'; location?: string | null; onClick?: () => void };

        // 1) Mandatory items
        const mandatoryList: Quick[] = all.filter(isRequiredItem).map((i: any) => ({
          id: `m-${i.id}`, time: i.time, end_time: i.end_time, title_ar: i.title_ar, title_en: i.title_en, kind: 'mandatory', location: i.location,
        }));

        // 2) Chosen "going" items + bookings + tournaments (exclude any mandatory dupes)
        const mandatoryIds = new Set(all.filter(isRequiredItem).map((i: any) => i.id));
        const chosenList: Quick[] = [];

        (myGoingActivities || []).forEach((g: any) => {
          if (mandatoryIds.has(g.id)) return;
          chosenList.push({
            id: `g-${g.id}`, time: g.time, end_time: g.end_time,
            title_ar: g.title_ar, title_en: g.title_en, kind: 'going', location: g.location,
            onClick: () => navigate('/schedule'),
          });
        });

        if (myReservation) {
          const dinnerItm = all.find(isDinnerItem);
          chosenList.push({
            id: `r-${myReservation.id}`,
            time: dinnerItm?.time || '20:30',
            end_time: dinnerItm?.end_time,
            title_ar: `حجز العشاء: ${myReservation.restaurants?.name_ar || ''}`,
            title_en: `Dinner reservation: ${myReservation.restaurants?.name_en || ''}`,
            kind: 'reservation',
            onClick: () => navigate('/restaurants'),
          });
        }

        (myTournaments || []).forEach((tn: any) => {
          chosenList.push({
            id: `t-${tn.id}`,
            time: tn.time, end_time: tn.end_time,
            title_ar: `بطولة: ${tn.title_ar}`,
            title_en: `Tournament: ${tn.title_en}`,
            kind: 'tournament',
            onClick: () => navigate('/schedule'),
          });
        });

        const dedup = (arr: Quick[]) => {
          const seen = new Set<string>();
          return arr.filter(q => {
            const k = `${q.kind}|${q.time || ''}|${q.title_ar.trim().toLowerCase()}`;
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          }).sort(byTime);
        };

        const mandatorySorted = dedup(mandatoryList);
        const chosenSorted = dedup(chosenList);

        const kindStyle = {
          mandatory: { icon: <Pin className="w-3.5 h-3.5" />, chip: 'bg-agenda-mandatory text-agenda-mandatory-fg', label: t('إلزامي', 'Required') },
          going: { icon: <Sparkles className="w-3.5 h-3.5" />, chip: 'bg-primary text-primary-foreground', label: t('اخترتها', 'Going') },
          reservation: { icon: <UtensilsCrossed className="w-3.5 h-3.5" />, chip: 'bg-vermilion text-primary-foreground', label: t('حجزك', 'Your booking') },
          tournament: { icon: <Trophy className="w-3.5 h-3.5" />, chip: 'bg-primary text-primary-foreground', label: t('بطولتك', 'Your tournament') },
        } as const;

        const renderRow = (q: Quick) => {
          const ks = kindStyle[q.kind];
          const Wrapper: any = q.onClick ? 'button' : 'div';
          return (
            <Wrapper
              key={q.id}
              onClick={q.onClick}
              className={`w-full text-start bg-card rounded-xl p-3 border border-border shadow-card flex items-center gap-3 ${q.onClick ? 'active:scale-[0.99] transition' : ''}`}
            >
              <div className={`flex flex-col items-center justify-center min-w-[52px] py-1 px-2 rounded-lg ${ks.chip}`}>
                {ks.icon}
                <span dir="ltr" className="text-[11px] font-bold mt-0.5">{formatTime12(q.time)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold text-muted-foreground">{ks.label}</p>
                <p className="text-sm font-bold leading-tight truncate">{t(q.title_ar, q.title_en)}</p>
                {(q.end_time || q.location) && (
                  <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                    {q.end_time && (
                      <span dir="ltr" className="inline-block">{formatTimeRange(q.time, q.end_time)}</span>
                    )}
                    {q.end_time && q.location ? ' • ' : ''}
                    {q.location || ''}
                  </p>
                )}
              </div>
              {q.onClick && (dir === 'rtl' ? <ChevLeft className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />)}
            </Wrapper>
          );
        };

        return (
        <motion.div variants={container} initial="hidden" animate="show" className="px-4 py-5 space-y-6">
          {/* Section 1: Mandatory */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wide px-1">
              {t('الإلزامي اليوم', 'Required today')}
            </h2>
            {mandatorySorted.length > 0 ? (
              <div className="space-y-2">{mandatorySorted.map(renderRow)}</div>
            ) : (
              <div className="bg-card rounded-xl p-4 border border-border text-center text-xs text-muted-foreground">
                {t('لا توجد فعاليات إلزامية اليوم', 'No required items today')}
              </div>
            )}
          </div>

          {/* Section 2: Chosen activities */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wide px-1">
              {t('فعالياتك اليوم', 'Your chosen activities')}
            </h2>
            {chosenSorted.length > 0 ? (
              <div className="space-y-2">{chosenSorted.map(renderRow)}</div>
            ) : (
              <div className="bg-card rounded-xl p-4 border border-dashed border-border text-center text-xs text-muted-foreground">
                {t('لم تختر أي فعالية بعد لهذا اليوم', "You haven't picked any activity yet")}
              </div>
            )}
          </div>

          {/* CTA: see remaining activities for the day */}
          <button
            onClick={() => navigate(`/schedule?day=${dayNum}`)}
            className="w-full rounded-2xl p-4 bg-ink text-primary-foreground shadow-card flex items-center gap-3 active:scale-[0.99] transition"
          >
            <div className="w-10 h-10 rounded-xl bg-primary-foreground/15 flex items-center justify-center flex-shrink-0">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div className="flex-1 text-start min-w-0">
              <p className="text-sm font-bold leading-tight">
                {t('اطلع على بقية الفعاليات لهذا اليوم', "See the rest of today's activities")}
              </p>
              <p className="text-[11px] text-primary-foreground/70 mt-0.5">
                {t('اكتشف وأضف فعاليات إذا كان عندك وقت', 'Discover and add more if you have time')}
              </p>
            </div>
            {dir === 'rtl' ? <ChevLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </button>
        </motion.div>
        );
      })()}

      <BottomNav />
    </div>
  );
};

export default TodayPage;
