import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import PrimaryNav from '@/components/BottomNav';
import PageHead from '@/components/PageHead';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { DoorOpen, UtensilsCrossed, Users, Camera, Gift, Headphones, Files, LayoutDashboard } from 'lucide-react';

/** Venue guide — grouped: venue & services, community, getting there & support. */
const MorePage: React.FC = () => {
  const { t, lang, dir } = useLanguage();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const groups = [
    {
      heading: { ar: 'المكان والخدمات', en: 'Venue & services' },
      note: { ar: 'مقعدك وخيارات الطعام والقهوة حولك', en: 'Your seat, and food and coffee nearby' },
      items: [
        { Icon: DoorOpen, ar: 'مقعدي أو مساحتي', en: 'My seat or space', en2: 'Where you are allocated', ar2: 'أين مقعدك أو مساحتك', path: '/room' },
        { Icon: UtensilsCrossed, ar: 'الطعام والقهوة', en: 'Food & coffee', en2: 'Open hours and bookings', ar2: 'ساعات العمل والحجز', path: '/restaurants' },
      ],
    },
    {
      heading: { ar: 'المجتمع', en: 'Community' },
      note: { ar: 'من حولك وما يُعرض عليك', en: 'Who is around you and what is on offer' },
      items: [
        { Icon: Users, ar: 'المشاركون', en: 'People', en2: 'Attendees and hosts', ar2: 'الحاضرون والمضيفون', path: '/peers' },
        { Icon: Camera, ar: 'الصور', en: 'Photos', en2: 'Shared moments', ar2: 'لقطات مشتركة', path: '/memories' },
        { Icon: Gift, ar: 'المزايا', en: 'Perks', en2: 'Offers for attendees', ar2: 'عروض للحاضرين', path: '/benefits' },
      ],
    },
    {
      heading: { ar: 'الوصول والدعم', en: 'Getting there & support' },
      note: { ar: 'تصاريحك وكيف تصل إلينا', en: 'Your passes and how to reach us' },
      items: [
        { Icon: Files, ar: 'التذاكر والتصاريح', en: 'Passes and documents', en2: 'Tickets, passes and arrival details', ar2: 'التذاكر والتصاريح وتفاصيل الوصول', path: '/tickets' },
        { Icon: Headphones, ar: 'فريق الدعم', en: 'Support team', en2: 'We answer throughout the event', ar2: 'نجيب طوال الفعالية', path: '/support' },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-paper pb-24 text-ink" dir={dir}>
      <PageHead
        eyebrow={t('كل ما تحتاجه أثناء الفعالية', 'Everything you need during the event')}
        title={t('دليل المكان', 'Venue guide')}
        lead={t('مقعدك، وخيارات الطعام والقهوة قريبًا، ومن حولك، وكيف تصل إلينا — ابدأ من هنا.', 'Your seat, food and coffee nearby, who is around you, and how to reach us — start here.')}
        actions={<LanguageSwitcher />}
      />

      <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-3 md:px-10">
        {groups.map((g) => (
          <section key={g.heading.en}>
            <h2 className="font-display text-xl font-extrabold">{g.heading[lang]}</h2>
            <p className="mt-0.5 text-xs text-ink-muted">{g.note[lang]}</p>
            <div className="rule mt-3" aria-hidden="true" />
            <ul>
              {g.items.map((it) => (
                <li key={it.path + it.en}>
                  <button
                    type="button"
                    onClick={() => navigate(it.path)}
                    className="flex w-full items-center gap-3 border-b border-ink/10 py-3 text-start transition hover:text-rust"
                  >
                    <it.Icon className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{lang === 'ar' ? it.ar : it.en}</span>
                      <span className="block text-xs text-ink-muted">{lang === 'ar' ? it.ar2 : it.en2}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {isAdmin && (
          <section className="md:col-span-3">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="flex w-full items-center gap-3 bg-ink p-4 text-start text-paper print-block-vermilion transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
              <span>
                <span className="font-display block text-lg font-extrabold">{t('مساحة المضيفين', 'Host workspace')}</span>
                <span className="block text-xs text-paper/70">{t('البرنامج، الحضور، التنبيهات، المقاعد والمزيد', 'Programme, attendance, notifications, seats and more')}</span>
              </span>
            </button>
          </section>
        )}
      </div>

      <PrimaryNav />
    </div>
  );
};

export default MorePage;
