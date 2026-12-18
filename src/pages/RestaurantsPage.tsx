import PageHead from '@/components/PageHead';
import { useEventDay } from '@/hooks/useEventDay';
import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import BottomNav from '@/components/BottomNav';
import RestaurantGuests from '@/components/RestaurantGuests';
import RatingWidget from '@/components/RatingWidget';
import { toast } from 'sonner';

type Restaurant = {
  id: string; slug: string; name_en: string; name_ar: string;
  cuisine_en: string | null; cuisine_ar: string | null;
  capacity: number; nightly_quota: number; price_range: string | null;
  highlights_en: string | null; highlights_ar: string | null;
  is_exclusive: boolean; requires_booking: boolean; sort_order: number;
  menu_url?: string | null;
};

type Reservation = { id: string; user_id: string; restaurant_id: string; day_num: number; meal: string };

const RestaurantsPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { dayToShow, totalDays } = useEventDay();
  const [picked, setActiveDay] = useState<number|null>(null);
  const activeDay=picked??dayToShow;

  const { data: restaurants } = useQuery({
    queryKey: ['restaurants'],
    queryFn: async () => {
      const { data, error } = await supabase.from('restaurants').select('*').eq('is_active', true).order('sort_order');
      if (error) throw error;
      return data as Restaurant[];
    },
  });

  const { data: reservations } = useQuery({
    queryKey: ['restaurant_reservations'],
    queryFn: async () => {
      const { data, error } = await supabase.from('restaurant_reservations').select('*');
      if (error) throw error;
      return data as Reservation[];
    },
  });

  const myDinner = reservations?.find(
    r => r.user_id === user?.id && r.day_num === activeDay && r.meal === 'dinner'
  );

  const dinnerGuests = (restaurantId: string) =>
    (reservations || []).filter(r => r.restaurant_id === restaurantId && r.day_num === activeDay && r.meal === 'dinner').map(r => r.user_id);
  const dinnerCount = (restaurantId: string) => dinnerGuests(restaurantId).length;

  const reserveMutation = useMutation({
    mutationFn: async (restaurantId: string) => {
      if (!user) throw new Error('Not authenticated');
      if (myDinner) {
        const { error } = await supabase.from('restaurant_reservations')
          .update({ restaurant_id: restaurantId })
          .eq('id', myDinner.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('restaurant_reservations')
          .insert({ user_id: user.id, restaurant_id: restaurantId, day_num: activeDay, meal: 'dinner' });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurant_reservations'] });
      qc.invalidateQueries({queryKey:['my_dinner_reservation']});
      toast.success(t('تم تأكيد الحجز', 'Reservation confirmed'));
    },
    onError: (e: any) => {
      const msg = e.message?.includes('fully booked')
        ? t('المطعم محجوز بالكامل لهذه الليلة', 'Restaurant is fully booked for this night')
        : e.message;
      toast.error(msg);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!myDinner) return;
      const { error } = await supabase.from('restaurant_reservations').delete().eq('id', myDinner.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurant_reservations'] });
      qc.invalidateQueries({queryKey:['my_dinner_reservation']});
      toast.success(t('تم إلغاء الحجز', 'Reservation cancelled'));
    },
  });

  return <main className="min-h-screen bg-paper pb-28 text-ink" dir={dir}>
    <PageHead eyebrow={t('دليل المكان','Venue guide')} title={t('الطعام والقهوة','Food & coffee')} lead={t('اختر يومًا لعرض خيارات الطعام والحجز.','Choose a day to check availability and book a table.')}/>
    <div className="mx-auto max-w-6xl px-5 md:px-10">
      <div className="flex flex-wrap gap-2 pb-6">{Array.from({length:totalDays??1},(_,i)=>i+1).map(d=><button key={d} onClick={()=>setActiveDay(d)} aria-pressed={activeDay===d} className={'min-h-11 border border-ink/20 px-4 text-sm font-bold '+(d===activeDay?'bg-ink text-paper':'')}>{t(`اليوم ${d}`,`Day ${d}`)}</button>)}</div>
      {!restaurants?.length && <p className="py-6">{t('لا توجد أماكن مضافة حاليًا.','No venues have been listed yet.')}</p>}
      {restaurants?.map(r=>{const booked=myDinner?.restaurant_id===r.id;const remaining=r.nightly_quota-dinnerCount(r.id);const busy=reserveMutation.isPending||cancelMutation.isPending;
       return <article key={r.id} className="grid gap-3 border-t border-ink/25 py-6 md:grid-cols-[1fr_1fr_auto] md:gap-8">
        <div><h2 className="text-2xl font-bold">{t(r.name_ar,r.name_en)}</h2><p className="mt-1 text-sm text-ink-muted">{t(r.cuisine_ar||'',r.cuisine_en||'')} {r.price_range}</p></div>
        <div><p>{t(r.highlights_ar||'',r.highlights_en||'')}</p>{r.menu_url&&<a href={r.menu_url} target="_blank" rel="noreferrer" className="font-bold text-wine underline">{t('قائمة الطعام','View menu')}</a>}<RestaurantGuests userIds={dinnerGuests(r.id)}/></div>
        <div>{!r.requires_booking||r.is_exclusive?<p className="text-sm font-semibold">{r.is_exclusive?t('حجز جماعي','Group booking'):t('لا يلزم الحجز','Walk in')}</p>:<button className="min-h-11 bg-wine px-4 font-bold text-white disabled:opacity-50" disabled={busy||(!booked&&remaining<=0)} onClick={()=>booked?cancelMutation.mutate():reserveMutation.mutate(r.id)}>{booked?t('ألغ الحجز','Cancel booking'):remaining<=0?t('مكتمل','Full'):myDinner?t('انقل حجزي','Move booking'):t('احجز للعشاء','Book dinner')}</button>}<RatingWidget targetType="restaurant" targetId={r.id} compact/></div>
       </article>})}
    </div><BottomNav/>
  </main>;
};
export default RestaurantsPage;
