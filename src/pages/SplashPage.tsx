import React from 'react';
import { useNavigate } from 'react-router-dom';

import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { BrandLockup } from '@/components/BrandMark';
import PageHead from '@/components/PageHead';
import { formatEventDate } from '@/lib/event-day';
import { APP_TAGLINE, COPYRIGHT, EVENT, ORGANIZER } from '@/config/app';

const monthIn = (dateISO: string, lang: 'ar' | 'en') =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(`${dateISO}T00:00:00Z`));

/** Landing screen: editorial cover — oversized date typography, the event name, the three programme blocks. */
const SplashPage: React.FC = () => {
  const { t, lang, dir } = useLanguage();
  const { session } = useAuth();
  const navigate = useNavigate();

  const start = new Date(`${EVENT.startDate}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + EVENT.days - 1);
  const startISO = start.toISOString().slice(0, 10);
  const endISO = end.toISOString().slice(0, 10);
  const range = `${formatEventDate(startISO, lang)} – ${formatEventDate(endISO, lang)}`;

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink" dir={dir}>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 md:px-10">
        <BrandLockup className="h-7" />
        <LanguageSwitcher />
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 pb-10 md:grid-cols-12 md:px-10">
        <section className="md:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">{EVENT.kind[lang]}</p>
          <div dir="ltr" className="mt-4 flex items-baseline gap-3 leading-none select-none" aria-hidden="true">
            <span className="font-display text-[clamp(66px,21vw,96px)] font-black leading-[0.94] md:text-[clamp(85px,11vw,148px)]">
              {Number(startISO.slice(8, 10))}
              <span className="text-vermilion">–</span>
              {Number(endISO.slice(8, 10))}
            </span>
          </div>
          <p className="mt-2 text-sm font-bold uppercase tracking-[0.22em] text-rust md:text-lg">{monthIn(startISO, lang)} {EVENT.year}</p>
          <h1 className="font-display mt-5 text-5xl font-extrabold leading-[1.02] md:text-7xl">{EVENT.name[lang]}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft md:text-lg">{t(APP_TAGLINE.ar, APP_TAGLINE.en)}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate(session ? '/home' : '/login')}
              className="inline-flex items-center gap-2 bg-wine px-6 py-3.5 text-base font-bold text-paper print-block-vermilion transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              {session ? t('افتح خطتي', 'Open my plan') : t('تسجيل الدخول', 'Sign in')}
            </button>
            <span className="text-sm text-ink-muted">{range}</span>
          </div>
        </section>

        <aside className="md:col-span-5 md:pb-2" aria-label={t('أقسام البرنامج', 'Programme blocks')}>
          <ul className="grid gap-3 sm:grid-cols-3 md:grid-cols-1">
            {EVENT.blocks.map((b, i) => (
              <li
                key={b.key}
                className={`flex items-center justify-between gap-4 p-4 text-paper ${i === 0 ? 'bg-vermilion text-ink print-block' : 'bg-ink print-block-vermilion'}`}
              >
                <span className="font-display text-lg font-extrabold leading-tight">{b[lang]}</span>
                <span className="font-display text-3xl font-black opacity-60">0{i + 1}</span>
              </li>
            ))}
          </ul>
        </aside>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 pb-6 md:px-10">
        <div className="rule" aria-hidden="true" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span>{t('تنظمها', 'Hosted by')} {ORGANIZER.name[lang]}</span>
          <span>{COPYRIGHT}</span>
        </div>
      </footer>
    </div>
  );
};

export default SplashPage;
