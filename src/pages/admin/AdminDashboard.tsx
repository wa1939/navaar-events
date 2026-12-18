import React from 'react';
import { EVENT } from '@/config/app';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const { data: profileStats } = useQuery({
    queryKey: ['admin_profile_stats'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, activated_at, room_number');
      if (error) throw error;
      const total = data.length;
      const activated = data.filter(p => p.activated_at).length;
      const withRoom = data.filter(p => p.room_number).length;
      return { total, activated, withRoom };
    },
  });

  const { data: roomStats } = useQuery({
    queryKey: ['admin_room_stats'],
    queryFn: async () => {
      const { data, error } = await supabase.from('room_inventory').select('id, is_assigned');
      if (error) throw error;
      const total = data.length;
      const assigned = data.filter(r => r.is_assigned).length;
      return { total, assigned };
    },
  });

  const { data: scheduleCount } = useQuery({
    queryKey: ['admin_schedule_count'],
    queryFn: async () => {
      const { data, error } = await supabase.from('schedule_items').select('id, tab').eq('is_active', true);
      if (error) throw error;
      const tournaments = data.filter(s => s.tab === 'tournaments').length;
      return { total: data.length, tournaments };
    },
  });

  const { data: notifCount } = useQuery({
    queryKey: ['admin_notif_count'],
    queryFn: async () => {
      const { count, error } = await supabase.from('notifications').select('*', { count: 'exact', head: true });
      if (error) throw error;
      return count || 0;
    },
  });

  const ps = profileStats || { total: 0, activated: 0, withRoom: 0 };
  const rs = roomStats || { total: 0, assigned: 0 };
  const sc = scheduleCount || { total: 0, tournaments: 0 };
  const roomPct = rs.total > 0 ? Math.round((rs.assigned / rs.total) * 100) : 0;

  const {data: programme=[]}=useQuery({queryKey:['host-programme'],queryFn: async()=>{
    const {data,error}=await supabase.from('schedule_items').select('id,day_num,title_ar,title_en,location,time,max_capacity').eq('is_active',true).order('day_num').order('time').limit(5);
    if(error)throw error;return data??[];
  }});
  const shortcuts=[
    [t('أرسل إشعارًا','Send an update'),'/admin/notifications'],
    [t('سجّل الحضور','Check people in'),'/admin/attendance'],
    [t('راجع الحجوزات','Check bookings'),'/admin/live-lists'],
    [t('خصّص مكانًا','Assign a space'),'/admin/rooms'],
    [t('ادعُ مشاركًا','Invite an attendee'),'/admin/guests'],
  ];
  return <AdminLayout><main className="mx-auto max-w-6xl px-5 pb-16 pt-8 md:px-10">
    <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-6"><div><p className="text-sm font-bold text-rust">{t(EVENT.name.ar,EVENT.name.en)}</p><h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">{t('إدارة الفعالية','Host desk')}</h1></div><button className="bg-wine px-5 py-3 font-bold text-white" onClick={()=>navigate('/admin/schedule')}>{t('عدّل البرنامج','Edit programme')}</button></div>
    <div className="grid grid-cols-2 divide-x divide-ink/15 border-b border-ink/40 md:grid-cols-4">{[
       [t('المشاركون','Attendees'),ps.total,`${ps.activated} ${t('حساب مفعّل','active')}`,'/admin/guests'],
       [t('الجلسات','Sessions'),sc.total,`${sc.tournaments} ${t('مسابقات','competitions')}`,'/admin/schedule'],
       [t('الأماكن','Spaces'),`${roomPct}%`,`${rs.assigned} / ${rs.total}`,'/admin/rooms'],
       [t('الإشعارات','Updates'),notifCount||0,t('سجل الإرسال','Delivery log'),'/admin/notifications']
     ].map(([label,value,sub,path])=><button key={path} onClick={()=>navigate(String(path))} className="p-4 text-start hover:bg-blush md:p-6"><span className="block text-sm font-semibold">{label}</span><strong dir="ltr" className="my-2 block text-4xl tabular-nums md:text-5xl">{value}</strong><span className="text-xs text-ink-muted">{sub}</span></button>)}</div>
    <div className="mt-10 grid gap-10 lg:grid-cols-[1.8fr_1fr]"><section><h2 className="mb-4 text-2xl font-bold">{t('بداية البرنامج','Programme opening')}</h2>{programme.length===0&&<p>{t('أضف الجلسة الأولى من محرر البرنامج.','Add your first session in the programme editor.')}</p>}
    {programme.map(x=><button key={x.id} onClick={()=>navigate('/admin/schedule')} className="grid w-full grid-cols-[64px_1fr_auto] items-center gap-4 border-t border-ink/20 py-4 text-start"><span className="font-mono text-lg" dir="ltr">{x.time}</span><span><b>{t(x.title_ar,x.title_en)}</b><span className="block text-sm text-ink-muted">{t(`اليوم ${x.day_num}`,`Day ${x.day_num}`)} · {x.location}</span></span><ArrowUpRight size={18}/></button>)}</section>
    <aside className="bg-ink p-6 text-paper"><h2 className="mb-4 text-2xl font-bold">{t('أدوات المنظم','Host tools')}</h2>{shortcuts.map(([label,path])=><button key={path} className="flex w-full items-center justify-between border-t border-paper/25 py-3 text-start font-semibold hover:text-vermilion" onClick={()=>navigate(path)}>{label}<ArrowUpRight size={18}/></button>)}</aside></div>
  </main></AdminLayout>;
};
export default AdminDashboard;
