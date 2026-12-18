import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useJourneyDays } from '@/hooks/useSchedule';
import { personalizeFlightItem } from '@/lib/personalize-flight';
import { formatEventDate } from '@/lib/event-day';
import { EVENT } from '@/config/app';
import PageHead from '@/components/PageHead';
import PrimaryNav from '@/components/BottomNav';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import AgendaBadge from '@/components/AgendaBadge';
import { Clock, Ticket } from 'lucide-react';

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Programme grouped by calendar date. */
const JourneyPage: React.FC = () => {
  const { t, lang, dir } = useLanguage();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: days, isLoading } = useJourneyDays();
  const { data: myFlightTickets } = useQuery({
    queryKey: ['my_flight_tickets_journey',user?.id],enabled:!!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('flight_tickets').select('direction, flight_date, flight_time, origin, destination').eq('user_id',user!.id);
      if (error) throw error;
      return data;
    },
  });
  const outboundTicket = myFlightTickets?.find((tk) => tk.direction === 'outbound');

  const dayNums = days ? Object.keys(days).map(Number).sort((a,b)=>a-b) : [];

  return (
    <div className="min-h-screen bg-paper pb-24 text-ink" dir={dir}>
      <PageHead
        eyebrow={t('البرنامج كاملًا', 'The whole programme')}
        title={t('كل الأيام', 'All days')}
        lead={`${formatEventDate(EVENT.startDate, lang)} – ${formatEventDate(addDays(EVENT.startDate, EVENT.days - 1), lang)} · ${EVENT.name[lang]}`}
        actions={<LanguageSwitcher />}
      />

      <div className="mx-auto max-w-6xl px-5 md:px-10">
        <button
          type="button"
          onClick={() => navigate('/tickets')}
          className="flex w-full items-center justify-between gap-3 border border-ink/15 bg-card px-4 py-3 text-start transition hover:border-ink/40"
        >
          <span className="flex items-center gap-3">
            <Ticket className="h-5 w-5 text-rust" aria-hidden="true" />
            <span>
              <span className="block text-sm font-bold">{t('التذاكر والتصاريح', 'Passes and documents')}</span>
              <span className="block text-xs text-ink-muted">{t('اختياري — إن وفّرها المنظم', 'Optional — when the organiser provides them')}</span>
            </span>
          </span>
        </button>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-ink-muted animate-pulse">{t('جارٍ التحميل...', 'Loading...')}</div>
        ) : (
          <div className="divide-y divide-ink/15">
            {dayNums.map((d) => {
              const dateISO = addDays(EVENT.startDate, d - 1);
              return (
                <section key={d} className="py-7 md:py-9">
                  <header className="flex items-end gap-4">
                    <span className="font-display text-6xl font-black leading-[0.85] md:text-7xl" aria-hidden="true">{String(d).padStart(2, '0')}</span>
                    <div className="pb-1">
                      <h2 className="font-display text-xl font-extrabold md:text-2xl">{t(`اليوم ${d}`, `Day ${d}`)}</h2>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rust">{formatEventDate(dateISO, lang)}</p>
                    </div>
                  </header>
                  <ol className="mt-4">
                    {days![d].map((raw) => personalizeFlightItem(raw, outboundTicket)).map((itm) => (
                      <li key={itm.id} className="grid grid-cols-[52px_1px_1fr] gap-3 border-t border-ink/10 py-3 md:grid-cols-[88px_1px_1fr] md:gap-5">
                        <div className="pt-0.5 font-display text-base font-bold tabular-nums md:text-lg">{itm.time}</div>
                        <div className="bg-ink/15" aria-hidden="true" />
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="text-base font-semibold leading-snug">{t(itm.title_ar ?? '', itm.title_en ?? '')}</p>
                            <AgendaBadge agendaClass={itm.agenda_class} />
                          </div>
                          {(itm.desc_ar || itm.desc_en) && <p className="mt-1 text-sm text-ink-soft">{t(itm.desc_ar ?? '', itm.desc_en ?? '')}</p>}
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden="true" />{itm.time}{itm.end_time ? ` – ${itm.end_time}` : ''}</span>
                            {itm.location && <span>{itm.location}</span>}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <PrimaryNav />
    </div>
  );
};

export default JourneyPage;
