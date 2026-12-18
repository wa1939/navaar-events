import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate, useLocation } from 'react-router-dom';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { BrandMark } from '@/components/BrandMark';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  LayoutDashboard, Users, CalendarClock, ListChecks, QrCode, Contact, Bell, DoorOpen, UtensilsCrossed, Shirt, Heart, Trophy, Files, Star, Menu, ArrowLeft,
} from 'lucide-react';

type Icon = React.ComponentType<{ className?: string }>;
interface NavItem { path: string; icon: Icon; ar: string; en: string }

/** Host workspace navigation, grouped the way an organiser thinks: programme, people, venue, communication, extras. */
const groups: Array<{ ar: string; en: string; items: NavItem[] }> = [
  {
    ar: 'البرنامج', en: 'Programme',
    items: [
      { path: '/admin', icon: LayoutDashboard, ar: 'نظرة عامة', en: 'Overview' },
      { path: '/admin/schedule', icon: CalendarClock, ar: 'الجدول', en: 'Schedule' },
      { path: '/admin/live-lists', icon: ListChecks, ar: 'القوائم المباشرة', en: 'Live lists' },
    ],
  },
  {
    ar: 'المشاركون', en: 'People',
    items: [
      { path: '/admin/guests', icon: Users, ar: 'الحاضرون', en: 'Attendees' },
      { path: '/admin/profiles', icon: Contact, ar: 'الملفات', en: 'Profiles' },
      { path: '/admin/attendance', icon: QrCode, ar: 'الحضور', en: 'Attendance' },
    ],
  },
  {
    ar: 'المكان (اختياري)', en: 'Venue (optional)',
    items: [
      { path: '/admin/rooms', icon: DoorOpen, ar: 'المقاعد والمساحات', en: 'Seats & spaces' },
      { path: '/admin/restaurants', icon: UtensilsCrossed, ar: 'الطعام', en: 'Food' },
      { path: '/admin/dress-code', icon: Shirt, ar: 'لباس المكان', en: 'Venue dress notes' },
      { path: '/admin/group-hours', icon: Heart, ar: 'أوقات مخصصة', en: 'Dedicated hours' },
    ],
  },
  {
    ar: 'التواصل', en: 'Communication',
    items: [{ path: '/admin/notifications', icon: Bell, ar: 'التنبيهات', en: 'Notifications' }],
  },
  {
    ar: 'إضافات (اختياري)', en: 'Extras (optional)',
    items: [
      { path: '/admin/tournaments', icon: Trophy, ar: 'المسابقات', en: 'Competitions' },
      { path: '/admin/flight-tickets', icon: Files, ar: 'ملفات الحضور', en: 'Attendee files' },
      { path: '/admin/ratings', icon: Star, ar: 'التقييمات', en: 'Ratings' },
    ],
  },
];
const allItems = groups.flatMap((g) => g.items);

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t, lang, dir } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const currentItem = allItems.find((i) => i.path === location.pathname) ?? allItems[0];

  const NavList = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label={t('مساحة المضيفين', 'Host workspace')}>
      {groups.map((g) => (
        <div key={g.en} className="mb-5">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-paper/40">{g[lang]}</p>
          <ul>
            {g.items.map((item) => {
              const active = location.pathname === item.path;
              return (
                <li key={item.path}>
                  <button
                    type="button"
                    onClick={() => { navigate(item.path); onNavigate?.(); }}
                    aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 border-s-2 px-3 py-2 text-start text-sm font-medium transition-colors ${
                      active ? 'border-vermilion bg-paper/10 text-paper' : 'border-transparent text-paper/60 hover:bg-paper/5 hover:text-paper'
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{lang === 'ar' ? item.ar : item.en}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-paper text-ink" dir={dir}>
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-ink text-paper md:flex">
        <div className="flex items-center gap-2 border-b border-paper/10 px-5 py-4">
          <BrandMark className="h-6 w-6 text-paper" />
          <span className="font-display text-lg font-extrabold">Navaar</span>
          <span className="ms-auto text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/50">{t('المضيفون', 'Hosts')}</span>
        </div>
        <NavList />
        <div className="border-t border-paper/10 p-3">
          <button type="button" onClick={() => navigate('/home')} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-paper/60 hover:text-paper">
            <ArrowLeft className={`h-4 w-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} aria-hidden="true" />
            {t('العودة إلى التطبيق', 'Back to the app')}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-ink/15 bg-paper/95 px-3 py-3 backdrop-blur md:hidden" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <button type="button" aria-label={t('القائمة', 'Menu')} className="border border-ink/20 bg-paper-card p-2">
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent side={dir === 'rtl' ? 'right' : 'left'} className="w-[82vw] max-w-[300px] border-0 bg-ink p-0 text-paper">
                <div className="flex h-full flex-col" dir={dir}>
                  <div className="flex items-center gap-2 border-b border-paper/10 p-5" style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top))' }}>
                    <BrandMark className="h-6 w-6 text-paper" />
                    <span className="font-display text-lg font-extrabold">Navaar</span>
                    <span className="ms-auto text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/50">{t('المضيفون', 'Hosts')}</span>
                  </div>
                  <NavList onNavigate={() => setOpen(false)} />
                  <div className="border-t border-paper/10 p-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
                    <button type="button" onClick={() => { setOpen(false); navigate('/home'); }} className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-paper/70 hover:text-paper">
                      <ArrowLeft className={`h-4 w-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} aria-hidden="true" />
                      {t('العودة إلى التطبيق', 'Back to the app')}
                    </button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
            <div className="min-w-0">
              <p className="mb-0.5 text-[10px] text-ink-muted">{t('مساحة المضيفين', 'Host workspace')}</p>
              <p className="truncate text-sm font-bold">{lang === 'ar' ? currentItem.ar : currentItem.en}</p>
            </div>
          </div>
          <LanguageSwitcher variant="dark" />
        </header>

        <main className="flex-1 overflow-y-auto" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
