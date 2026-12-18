import { Accessibility, Info, PencilRuler } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { benefits } from '@/config/benefits';
import PageHead from '@/components/PageHead';
import PrimaryNav from '@/components/BottomNav';
import { Link } from 'react-router-dom';
const icons = {Accessibility,Info,PencilRuler};
export default function BenefitsPage(){
  const {dir,t}=useLanguage();
  return <main dir={dir} className="min-h-screen bg-paper pb-28"><PageHead eyebrow={t('دليل المكان','Venue guide')} title={t('الخدمات','Services')}/>
    <section className="mx-auto max-w-6xl px-5 md:px-10">{benefits.map(b=>{const Icon=icons[b.iconName as keyof typeof icons]??Info;return <article key={b.id} className="grid grid-cols-[44px_1fr] gap-4 border-b border-ink/20 py-6"><Icon size={30} className="text-rust"/><div><h2 className="text-xl font-bold">{t(b.titleAr,b.titleEn)}</h2><p className="mt-2">{t(b.descAr,b.descEn)}</p></div></article>})}
    <Link to="/support" className="mt-8 inline-block bg-wine px-5 py-3 font-semibold text-paper">{t('تواصل مع المنظم','Contact host')}</Link></section><PrimaryNav/></main>;
}
