import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSearchParams } from 'react-router-dom';
import PrimaryNav from '@/components/BottomNav';
import PageHead from '@/components/PageHead';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import VenueActivitiesTab from '@/components/schedule/VenueActivitiesTab';
import TournamentTab from '@/components/schedule/TournamentTab';
import ProgramTab from '@/components/schedule/ProgramTab';
import { BookOpen, Printer, Trophy } from 'lucide-react';
import { EVENT } from '@/config/app';

type TabKey = 'program' | 'venue' | 'tournaments';

const icons: Record<TabKey, React.ReactNode> = {
  program: <BookOpen className="h-4 w-4" aria-hidden="true" />,
  venue: <Printer className="h-4 w-4" aria-hidden="true" />,
  tournaments: <Trophy className="h-4 w-4" aria-hidden="true" />,
};

/** Explore — the whole programme in three blocks: talks & workshops, studios & fair, competitions. */
const SchedulePage: React.FC = () => {
  const { t, lang, dir } = useLanguage();
  const [searchParams, setParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab: TabKey = tabParam === 'tournaments' || tabParam === 'program' ? tabParam : 'venue';
  const activeTab = initialTab;
  const setActiveTab = (key: TabKey) => { const next=new URLSearchParams(searchParams); next.set('tab', key); setParams(next); };

  return (
    <div className="min-h-screen bg-paper pb-24 text-ink" dir={dir}>
      <PageHead
        eyebrow={EVENT.name[lang]}
        title={t('استكشف البرنامج', 'Explore the programme')}
        lead={t('اختر يومًا وافتح أي جلسة لإضافتها إلى خطتك.', 'Pick a day and open a session to add it to your plan.')}
        actions={<LanguageSwitcher />}
      />

      <div className="mx-auto max-w-6xl px-5 md:px-10">
        <div role="tablist" className="flex flex-wrap gap-1 border-b border-ink">
          {EVENT.blocks.map((b) => {
            const key = b.key as TabKey;
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(key)}
                className={`-mb-px flex items-center gap-2 border-b-[3px] px-1.5 md:px-3 py-3 text-sm font-bold transition-colors ${
                  active ? 'border-vermilion text-ink' : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {icons[key]}
                <span>{b[lang]}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-5">
          {activeTab === 'program' && <ProgramTab />}
          {activeTab === 'venue' && <VenueActivitiesTab />}
          {activeTab === 'tournaments' && <TournamentTab />}
        </div>
      </div>

      <PrimaryNav />
    </div>
  );
};

export default SchedulePage;
