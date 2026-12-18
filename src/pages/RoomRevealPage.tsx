import PageHead from '@/components/PageHead';
import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import BottomNav from '@/components/BottomNav';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const RoomRevealPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [animating, setAnimating] = useState(false);
  const [revealedRoom, setRevealedRoom] = useState<{ room_number: string; zone: string; space_type?: string | null; location?: string | null; side?: string | null } | null>(null);

  const { data: myRoom, isLoading: roomLoading } = useQuery({
    queryKey: ['my_room', user?.id, profile?.room_number],
    enabled: !!user,
    queryFn: async () => {
      // First try by assigned_to
      const { data: byAssign } = await supabase
        .from('room_inventory')
        .select('room_number, zone, space_type, location, side')
        .eq('assigned_to', user!.id)
        .maybeSingle();
      if (byAssign) return byAssign;
      // Fallback: profile has a room_number set by admin (shared rooms case)
      if (profile?.room_number) {
        const { data: byNum } = await supabase
          .from('room_inventory')
          .select('room_number, zone, space_type, location, side')
          .eq('room_number', profile.room_number)
          .maybeSingle();
        if (byNum) return byNum;
        return {
          room_number: profile.room_number,
          zone: profile.room_zone || '',
          space_type: null,
          location: null,
          side: null,
        };
      }
      return null;
    },
  });

  const hasRoom = !!myRoom?.room_number;

  const handleReveal = async () => {
    if (animating || hasRoom || !user) return;
    setAnimating(true);

    try {
      const { data, error } = await supabase.rpc('assign_random_room', { p_user_id: user.id });
      if (error) throw error;
      if (data && data.length > 0) {
        setRevealedRoom(data[0]);
        setAnimating(false);
        await refreshProfile();
      } else {
        throw new Error('No rooms available');
      }
    } catch (err: any) {
      setAnimating(false);
      toast.error(t('لا توجد أماكن متاحة الآن.', 'No spaces available right now.'));
    }
  };

  const roomData = revealedRoom || (hasRoom ? {
    room_number: myRoom!.room_number,
    zone: myRoom!.zone || '',
    space_type: myRoom?.space_type,
    location: myRoom?.location,
    side: myRoom?.side,
  } : null);
  const revealed = !!roomData;

  return <main className="min-h-screen bg-paper pb-28 text-ink" dir={dir}>
    <PageHead eyebrow={t('دليل المكان','Venue guide')} title={t('مكاني','My space')} lead={t('تفاصيل المساحة التي خصصها لك المنظم.','Details of your assigned space.')}/>
    <div className="mx-auto max-w-6xl px-5 md:px-10">
     {roomLoading ? <p role="status">{t('جارٍ التحميل…','Loading…')}</p> : roomData ? <article className="grid gap-6 md:grid-cols-2">
       <div className="bg-ink p-7 text-paper"><p className="text-sm font-bold">{t('الرقم','Assignment')}</p><h2 dir="ltr" className="mt-12 break-all font-display text-6xl font-black tracking-tight md:text-8xl">{roomData.room_number}</h2><div className="mt-8 h-2 w-24 bg-vermilion"/></div>
       <dl>{[[t('المنطقة','Zone'),roomData.zone],[t('النوع','Type'),roomData.space_type],[t('الموقع','Location'),roomData.location],[t('القسم','Section'),roomData.side]].map(([label,value])=>value?<div key={label} className="flex flex-wrap justify-between gap-4 border-b border-ink/30 py-5"><dt>{label}</dt><dd className="font-bold">{value}</dd></div>:null)}</dl>
     </article> : <div className="max-w-lg border-s-4 border-vermilion bg-card p-6"><p className="mb-5 text-lg">{t('لم يُخصّص لك مكان بعد. اختر مكانًا من المتاح.','No assignment yet. Request one of the available spaces.')}</p><button className="bg-wine px-5 py-3 font-semibold text-white disabled:opacity-50" onClick={handleReveal} disabled={animating || !user}>{animating?t('جارٍ التخصيص…','Assigning…'):t('خصّص لي مكانًا','Assign a space')}</button></div>}
     <button className="mt-10 border-b border-ink py-2 font-bold" onClick={()=>navigate('/more')}>{t('دليل المكان','Venue directory')}</button>
    </div><BottomNav/>
  </main>;
};
export default RoomRevealPage;
