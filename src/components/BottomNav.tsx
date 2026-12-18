import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  CalendarDays, BookOpen, Ticket, Menu, Clock, CalendarRange, DoorOpen, UtensilsCrossed,
  Bell, CircleHelp, Users, Camera, Gift, LayoutDashboard, Files, LogOut, X,
} from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BrandMark } from '@/components/BrandMark';

type Icon = React.ComponentType<{ className?: string }>;

/** Compact primary navigation: Plan · Explore · Passes · Directory. Everything else lives in the Directory sheet. */
const primary: Array<{ path: string; ar: string; en: string; Icon: Icon; match: string[] }> = [
  { path: '/home', ar: 'خطتي', en: 'Plan', Icon: CalendarDays, match: ['/home', '/today', '/journey'] },
  { path: '/schedule', ar: 'استكشف', en: 'Explore', Icon: BookOpen, match: ['/schedule'] },
  { path: '/tickets', ar: 'تذاكري', en: 'Passes', Icon: Ticket, match: ['/tickets'] },
];

const directory: Array<{ heading: { ar: string; en: string }; items: Array<{ path: string; ar: string; en: string; Icon: Icon; admin?: boolean }> }> = [
  {
    heading: { ar: 'يومي', en: 'My day' },
    items: [
      { path: '/today', ar: 'اليوم', en: 'Today', Icon: Clock },
      { path: '/journey', ar: 'كل الأيام', en: 'All days', Icon: CalendarRange },
      { path: '/notifications', ar: 'الإشعارات', en: 'Notifications', Icon: Bell },
    ],
  },
  {
    heading: { ar: 'المكان والخدمات (اختياري)', en: 'Venue & services (optional)' },
    items: [
      { path: '/room', ar: 'مكاني', en: 'My space', Icon: DoorOpen },
      { path: '/restaurants', ar: 'الطعام والقهوة', en: 'Food & coffee', Icon: UtensilsCrossed },
      { path: '/more', ar: 'دليل المكان', en: 'Venue directory', Icon: Menu },
    ],
  },
  {
    heading: { ar: 'المجتمع', en: 'Community' },
    items: [
      { path: '/peers', ar: 'المشاركون', en: 'People', Icon: Users },
      { path: '/memories', ar: 'الصور', en: 'Photos', Icon: Camera },
      { path: '/benefits', ar: 'المزايا', en: 'Perks', Icon: Gift },
      { path: '/support', ar: 'الدعم', en: 'Support', Icon: CircleHelp },
    ],
  },
  {
    heading: { ar: 'التنقل (اختياري)', en: 'Getting there (optional)' },
    items: [{ path: '/tickets', ar: 'التذاكر والتصاريح', en: 'Passes and documents', Icon: Files }],
  },
];

const DirectorySheet: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [open, setOpen] = React.useState(false);
  const go = (path: string) => { setOpen(false); navigate(path); };
  const Label: React.FC<{ ar: string; en: string }> = ({ ar, en }) => <>{lang === 'ar' ? ar : en}</>;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" className="flex flex-col items-center gap-0.5 px-2 py-1 text-ink-soft hover:text-ink" aria-label={t('الدليل', 'Directory')}>
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium">{t('الدليل', 'Directory')}</span>
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="bg-paper text-ink border-ink/15 max-h-[85vh] overflow-y-auto rounded-t-2xl">
        <SheetHeader className="text-start">
          <SheetTitle className="font-display text-2xl font-extrabold">{t('الدليل', 'Directory')}</SheetTitle>
        </SheetHeader>
        <div className="grid gap-6 px-4 pb-8 pt-2 md:grid-cols-2">
          {directory.map((group) => (
            <section key={group.heading.en}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{group.heading[lang]}</p>
              <ul className="mt-2 divide-y divide-ink/10 border-y border-ink/15">
                {group.items.map((it) => (
                  <li key={it.path + it.en}>
                    <button type="button" onClick={() => go(it.path)} className="flex w-full items-center gap-3 py-3 text-start text-sm font-medium hover:text-rust">
                      <it.Icon className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                      <Label ar={it.ar} en={it.en} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{t('مساحة العمل', 'Workspace')}</p>
            <ul className="mt-2 divide-y divide-ink/10 border-y border-ink/15">
              {isAdmin && (
                <li>
                  <button type="button" onClick={() => go('/admin')} className="flex w-full items-center gap-3 py-3 text-start text-sm font-medium hover:text-rust">
                    <LayoutDashboard className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                    {t('مضيفو الفعالية', 'Host workspace')}
                  </button>
                </li>
              )}
              <li>
                <button type="button" onClick={() => { signOut(); setOpen(false); }} className="flex w-full items-center gap-3 py-3 text-start text-sm font-medium text-rust">
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  {t('تسجيل الخروج', 'Sign out')}
                </button>
              </li>
            </ul>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
};

/** Compact primary navigation. Mobile: bottom bar with the three destinations + Directory sheet. Desktop: top rail. */
const PrimaryNav: React.FC = () => {
  const { t, lang } = useLanguage();
  const { isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (paths: string[]) => paths.some((p) => location.pathname === p || location.pathname.startsWith(p + '/'));

  const item = (it: (typeof primary)[number]) => {
    const active = isActive(it.match);
    return (
      <button
        key={it.path}
        type="button"
        onClick={() => navigate(it.path)}
        className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] font-semibold transition-colors md:flex-row md:gap-2 md:px-3 md:py-2 md:text-sm ${
          active ? 'text-ink' : 'text-ink-muted hover:text-ink'
        }`}
        aria-current={active ? 'page' : undefined}
      >
        <it.Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : ''}`} aria-hidden="true" />
        <span>{lang === 'ar' ? it.ar : it.en}</span>
        {active && <span className="absolute inset-x-2 -bottom-px h-[3px] bg-vermilion md:hidden" aria-hidden="true" />}
        {active && <span className="hidden md:inline-block h-1.5 w-1.5 bg-vermilion" aria-hidden="true" />}
      </button>
    );
  };

  return (
    <>
      {/* Mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-ink/15 bg-paper/95 backdrop-blur safe-bottom md:hidden" aria-label={t('التنقل الرئيسي', 'Primary')}>
        <div className="mx-auto flex max-w-lg items-stretch justify-between px-2">
          {primary.map(item)}
          <DirectorySheet isAdmin={isAdmin} />
        </div>
      </nav>
      {/* Desktop rail */}
      <nav className="fixed inset-x-0 top-0 z-40 hidden border-b border-ink/15 bg-paper/95 backdrop-blur md:block" aria-label={t('التنقل الرئيسي', 'Primary')}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-10">
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => navigate('/home')} className="flex items-center gap-2 py-3 text-ink" aria-label="Navaar">
              <BrandMark className="h-6 w-6" />
              <span className="sr-only">Navaar</span>
            </button>
            <div className="flex items-center gap-1">{primary.map(item)}</div>
          </div>
          <div className="flex items-center gap-1">
            {isAdmin && (
              <button type="button" onClick={() => navigate('/admin')} className="px-3 py-2 text-sm font-semibold text-ink-muted hover:text-ink">
                {t('مساحة المضيفين', 'Host workspace')}
              </button>
            )}
            <DirectorySheet isAdmin={isAdmin} />
          </div>
        </div>
      </nav>
    </>
  );
};

export default PrimaryNav;
