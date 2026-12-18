import PageHead from '@/components/PageHead';
import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import BottomNav from '@/components/BottomNav';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import RatingWidget from '@/components/RatingWidget';

const TicketsPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['my_flight_tickets', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('flight_tickets')
        .select('*')
        .eq('user_id', user!.id);
      if (error) throw error;
      return data;
    },
  });

  const openFile = async (path: string, download = false) => {
    const { data, error } = await supabase.storage.from('flight-tickets').createSignedUrl(path, 60 * 10);
    if (error || !data?.signedUrl) {
      toast.error(t('تعذر فتح الملف', 'Could not open file'));
      return;
    }
    if (download) {
      const a = document.createElement('a');
      a.href = data.signedUrl;
      a.download = path.split('/').pop() || 'ticket.pdf';
      a.click();
    } else {
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return <main dir={dir} className="min-h-screen bg-paper pb-28 text-ink">
   <PageHead eyebrow={t('ملفاتي','Documents')} title={t('التذاكر والتصاريح','Passes')} lead={t('هنا تجد الملفات التي يشاركها المنظم معك.','Files your host has shared with you.')}/>
   <div className="mx-auto max-w-6xl px-5 md:px-10">
    {isLoading ? <p role="status">{t('جارٍ التحميل…','Loading…')}</p> : !tickets?.length ? <p className="border-s-4 border-vermilion p-5">{t('لم يضف المنظم ملفات بعد.','Your host hasn’t added any files yet.')}</p> : tickets.map(tk=><article key={tk.id} className="border-b border-ink/25 py-6 md:grid md:grid-cols-[1fr_auto] md:items-center md:gap-5">
       <div><small className="text-xs font-bold uppercase tracking-wider text-rust" dir="ltr">{[tk.flight_date,tk.flight_time].filter(Boolean).join('   /   ')}</small><h2 className="my-2 text-2xl font-bold">{tk.origin && tk.destination ? <bdi dir="ltr">{tk.origin} → {tk.destination}</bdi> : tk.file_name || t('مستند','Document')}</h2><p className="text-sm text-ink-soft">{tk.direction==='outbound'?t('الذهاب','Outbound'):t('العودة','Return')}</p></div>
       <div className="my-4 flex flex-wrap gap-3"><button className="bg-wine px-5 py-3 font-bold text-white" onClick={()=>openFile(tk.storage_path)}>{t('افتح الملف','Open file')}</button><button onClick={()=>openFile(tk.storage_path,true)} className="border border-ink px-5 py-3 font-semibold">{t('تنزيل','Download')}</button></div>
       <details className="mt-2 md:col-span-2"><summary className="cursor-pointer py-2 text-sm font-bold">{t('قيّم التنقل','Rate transport')}</summary><p>{t('الخدمة','Service')}</p><RatingWidget targetType={tk.direction==='outbound'?'flight_outbound':'flight_return'} compact/><p>{t('التوصيل','Transfer')}</p><RatingWidget targetType={tk.direction==='outbound'?'transfer_to_venue':'transfer_to_airport'} compact/></details>
    </article>)}
    <button onClick={()=>navigate('/home')} className="mt-8 border-b border-ink py-2 font-bold">{t('ارجع إلى خطتي','Back to my plan')}</button>
   </div><BottomNav/>
  </main>;
};
export default TicketsPage;
