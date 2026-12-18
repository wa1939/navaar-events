import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useScheduleItems } from '@/hooks/useSchedule';
import { useMyActivityStatuses, useSetActivityStatus } from '@/hooks/useActivityStatus';
import { useEventDay } from '@/hooks/useEventDay';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import RatingWidget from '@/components/RatingWidget';
import ActivityParticipants from './ActivityParticipants';
import GroupTab from './GroupTab';
import { ArrowUpRight, ChevronDown, Search } from 'lucide-react';

/** Programme browser. A capped session is independent of the day it runs on. */
export default function VenueActivitiesTab({program=false}:{program?:boolean}) {
  const {t,lang}=useLanguage(); const {user}=useAuth(); const {dayToShow,totalDays}=useEventDay();
  const [params,setParams]=useSearchParams(); const qc=useQueryClient();
  const [needle,search]=useState(''); const [mode,filter]=useState<'all'|'highlights'|'group'|'open'|'paid'>('all');
  const [venue,setVenue]=useState('all'); const [cat,setCat]=useState('all');
  const [expanded,toggle]=useState<string|null>(null);
  const requested=Number(params.get('day')); const day=Number.isInteger(requested)&&requested>0&&requested<=(totalDays??1)?requested:dayToShow;
  const {data:dayRows=[],isLoading,error}=useScheduleItems(undefined,day);
  const rows = useMemo(() => program ? dayRows.filter(row => row.tab === 'program') : dayRows, [dayRows, program]);
  // Existing reserved tracks share one start time. Ordinary overlapping talks are not tracks.
  const tracks = dayRows.filter(row => row.tab !== 'tournaments' && row.is_organizer_reserved && !row.group_only &&
    (row.agenda_class === 'reserved' || row.agenda_class === 'mandatory') && (row.max_capacity ?? 0) > 0);
  const parallel = tracks.filter(row => tracks.some(other => other.id !== row.id && other.time === row.time));
  const {data:choices={}}=useMyActivityStatuses();const setChoice=useSetActivityStatus();
  const ids=dayRows.filter(x=>x.max_capacity && x.tab!=='tournaments').map(x=>x.id);
  const {data:regs=[],isLoading:pending,isError:unavailable}=useQuery({queryKey:['seat-list',ids.join(','),user?.id],enabled:!!ids.length&&!!user,queryFn:async()=>{
    const {data,error}=await supabase.from('tournament_registrations').select('id,user_id,schedule_item_id,registered_at').in('schedule_item_id',ids).order('registered_at').order('id');
    if(error) throw error;return data??[];
  }});
  const reserve=useMutation({mutationFn:async({id,existing,switchFrom}:{id:string;existing?:string;switchFrom?:string})=>{
    if (!user) throw new Error('Sign in');
    const own = (key: string) => supabase.from('tournament_registrations')
      .delete().eq('id', key).eq('user_id', user.id).select('id');
    if (existing) {
      const { error } = await own(existing);
      if (error) throw error;
      return;
    }
    // Keep the previous place until the new one exists. Only undo our own insert.
    const newId = crypto.randomUUID();
    const { error } = await supabase.from('tournament_registrations')
      .insert({ id: newId, user_id: user.id, schedule_item_id: id });
    if (error) throw error;
    if (!switchFrom) return;

    try {
      const released = await own(switchFrom);
      if (!released.error && released.data?.some(row => row.id === switchFrom)) return;
    } catch {
      // A missing reply does not establish whether the server committed the delete.
    }
    try {
      const check = await supabase.from('tournament_registrations').select('id')
        .eq('user_id', user.id).in('id', [switchFrom, newId]);
      if (check.error || !check.data) throw new Error('review-bookings');
      const current = new Set(check.data.map(row => row.id));
      if (!current.has(switchFrom) && current.has(newId)) return;
      if (current.has(switchFrom) && current.has(newId)) {
        const undo = await own(newId);
        if (undo.error || !undo.data?.some(row => row.id === newId)) throw new Error('review-bookings');
      }
    } catch {
      throw new Error('review-bookings');
    }
    throw new Error('switch-failed');
  },onSuccess:()=>toast.success(t('حُدّث الحجز','Booking updated')),
  onError:(err)=>toast.error(err.message==='review-bookings' ? t('تعذّر التحقق من التبديل. راجع الحجزين قبل المتابعة.','Switch not confirmed. Check both bookings before continuing.') : t('تعذّر تحديث الحجز. حاول مرة أخرى.','Could not update this booking. Try again.')),
  onSettled:async()=>{await Promise.all(['seat-list','home_glance_tournaments','my_tournament_regs_today','live_list','schedule_items'].map(key=>qc.invalidateQueries({queryKey:[key]})));}});
  const occupied = parallel.filter(row => regs.some(r => r.user_id === user?.id && r.schedule_item_id === row.id));
  const choiceTimes = [...new Set(parallel.map(row => row.time))];
  const venues=Array.from(new Set(rows.map(x=>x.location).filter((v):v is string=>!!v))).sort();
  const cats=Array.from(new Set(rows.map(x=>x.category).filter((v):v is string=>!!v))).sort();
  const categoryName=(value:string)=>({session:t('جلسة','Session'),workshop:t('ورشة','Workshop'),break:t('استراحة','Break'),exhibition:t('معرض','Exhibition'),dining:t('طعام','Dining'),meal:t('وجبة','Meal'),tour:t('جولة','Tour'),dinner:t('عشاء','Dinner')} as Record<string,string>)[value] ?? value;
  const matches=useMemo(()=>rows.filter(x=>(mode==='all'||(mode==='highlights'&&x.dont_miss)||(mode==='group'&&x.group_only)||(mode==='paid'&&x.is_paid)||(mode==='open'&&!x.is_organizer_reserved&&!x.group_only&&!x.is_mandatory))&&(venue==='all'||x.location===venue)&&(cat==='all'||x.category===cat)&&[x.title_ar,x.title_en,x.location,x.zone,x.category].join(' ').toLowerCase().includes(needle.trim().toLowerCase())).sort((a,b)=>a.time.localeCompare(b.time)),[rows,mode,needle,venue,cat]);
  return <section className="pb-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap gap-1" aria-label={t('الأيام','Days')}>{Array.from({length:totalDays??1},(_,i)=>i+1).map(n=><button key={n} className={'min-h-11 px-4 text-sm font-bold '+(n===day?'bg-ink text-paper':'border border-ink/20 hover:bg-blush')} aria-pressed={n===day} onClick={()=>{const next=new URLSearchParams(params);next.set('day',String(n));setParams(next);toggle(null);setCat('all');setVenue('all')}}>{t(`اليوم ${n}`,`Day ${n}`)}</button>)}</div>
      <label className="flex min-h-11 w-full items-center gap-2 border-b border-ink pb-1 md:w-72"><Search size={17}/><input type="search" className="min-w-0 flex-1 bg-transparent p-1 text-base" value={needle} onChange={e=>search(e.target.value)} aria-label={t('ابحث في الجدول','Search schedule')} placeholder={t('ابحث عن جلسة أو مكان','Find a session or venue')}/></label>
    </div>
    <div className="flex flex-wrap gap-x-5 py-4">{([['all','الكل','All'],['highlights','مختارات','Picks'],['group','للمجموعات','Groups'],['paid','برسوم','Paid'],['open','للجميع','Open']] as const).map(([key,ar,en])=><button key={key} aria-pressed={key===mode} className={'min-h-10 border-b-2 font-semibold text-sm '+(mode===key?'border-rust text-wine':'border-transparent text-ink-soft')} onClick={()=>filter(key)}>{t(ar,en)}</button>)}</div>
    {(venues.length>1||cats.length>0)&&<div className="flex flex-wrap items-center gap-3 pb-3">
      {venues.length>1&&<label className="flex min-h-11 items-center gap-2 border border-ink/20 bg-paper-card px-3 text-sm"><span className="text-ink-muted">{t('المكان','Venue')}</span><select className="bg-transparent p-1 text-sm font-semibold" value={venue} onChange={e=>setVenue(e.target.value)} aria-label={t('المكان','Venue')}><option value="all">{t('كل الأماكن','All venues')}</option>{venues.map(v=><option key={v} value={v}>{v}</option>)}</select></label>}
      {cats.length>0&&<div className="flex flex-wrap gap-2" aria-label={t('التصنيف','Category')}>{cats.map(c=><button key={c} aria-pressed={cat===c} className={'min-h-9 border px-3 text-xs font-semibold '+(cat===c?'bg-ink text-paper':'border-ink/25 text-ink-soft')} onClick={()=>setCat(cat===c?'all':c)}>{categoryName(c)}</button>)}</div>}
    </div>}
    {isLoading?<p role="status">{t('جارٍ تحميل الجدول…','Loading schedule…')}</p>:error?<p role="alert">{t('تعذّر تحميل الجدول','Could not load the schedule')}</p>:!matches.length?<p className="py-8">{t('لا توجد جلسات مطابقة','No sessions match')}</p>:null}
    {choiceTimes.map(time => {
      const options=parallel.filter(row=>row.time===time);
      if(!options.some(row=>matches.some(match=>match.id===row.id))) return null;
      const chosen=occupied.find(row=>row.time===time);
      return <aside key={time} className="mb-4 border-s-4 border-vermilion bg-paper-card p-4">
        <strong>{time} · {t('اختر مسارًا واحدًا','Choose one track')}</strong>
        <p className="text-sm">{chosen ? t(`اختيارك: ${chosen.title_ar}`,`Your choice: ${chosen.title_en}`) : t('اختر أحد المسارات المتزامنة واحجز مقعدك.','Book one of the parallel sessions below.')}</p>
      </aside>;
    })}
    {matches.map(x=>{
      const list=regs.filter(r=>r.schedule_item_id===x.id);const index=list.findIndex(r=>r.user_id===user?.id);const cap=x.max_capacity??0;
      const myStatus=choices[x.id]; const open=expanded===x.id;const selected=!!myStatus&&myStatus!=='resting';
      const isTrack=parallel.some(row=>row.id===x.id);
      const conflict=isTrack ? regs.find(r=>r.user_id===user?.id && r.schedule_item_id!==x.id && parallel.some(other=>other.id===r.schedule_item_id && other.time===x.time)) : undefined;
      return <article className="border-t border-ink/25" key={x.id}>
        <button aria-expanded={open} className="grid w-full grid-cols-[60px_1fr_auto] items-start gap-3 py-5 text-start hover:bg-ink/5 md:grid-cols-[134px_1fr_auto]" onClick={()=>toggle(open?null:x.id)}>
          <span className="text-lg font-bold tabular-nums md:text-3xl" dir="ltr">{x.time}<small className="block text-xs font-medium text-ink-muted">{x.end_time}</small></span>
          <span><span className="block text-lg font-extrabold leading-snug md:text-2xl">{t(x.title_ar,x.title_en)}</span>
          <span className="mt-1 block text-sm text-ink-soft">{[x.location,x.is_mandatory?t('أساسي','Required'):x.group_only?t('للمجموعة','Group'):isTrack?t('مسار','Track'):null,x.is_paid?t('برسوم','Paid'):null,x.dont_miss?t('مختار','Pick'):null].filter(Boolean).join(' · ')}</span>
          {selected&&<span className="mt-1 inline-block bg-blush px-2 py-1 text-xs font-bold text-wine">{myStatus==='going'?t('في خطتي','On my plan'):myStatus==='interested'?t('مهتم','Interested'):t('قيد التخطيط','Planning')}</span>}
          {cap>0&&x.tab!=='tournaments'&&!pending&&!unavailable&&<span className="mt-2 block text-xs font-semibold text-rust">{index>=0?(index<cap?t('مقعد محجوز','Seat booked'):t(`قائمة الانتظار: ${index-cap+1}`,`Waitlist: ${index-cap+1}`)):list.length > cap ? t(`${cap}/${cap} محجوز — في قائمة الانتظار: ${list.length-cap}`,`${cap}/${cap} booked — waiting: ${list.length-cap}`) : t(`${list.length}/${cap} محجوز — المتاح ${cap-list.length}`,`${list.length}/${cap} booked — ${cap-list.length} seats left`)}</span>}</span>
          <ChevronDown className={'mt-1 h-5 w-5 '+(open?'rotate-180':'')}/>
        </button>
        {open&&<div className="mb-5 border-s-[3px] border-vermilion bg-paper-card p-4 md:ms-[146px]">
          <p className="text-sm leading-relaxed">{t(x.desc_ar||'',x.desc_en||'')}</p>
          <div className="my-3 flex flex-wrap gap-2">{([['going','سأحضر','Going'],['interested','مهتم','Interested'],['planning','أخطط للحضور','Planning'],['resting','لن أحضر','Not going']] as const).map(([key,ar,en])=><button key={key} disabled={setChoice.isPending} aria-pressed={myStatus===key} onClick={()=>setChoice.mutate({scheduleItemId:x.id,status:key},{onError:()=>toast.error(t('تعذّر حفظ اختيارك','Could not save your choice'))})} className={'min-h-11 border px-3 text-sm font-semibold '+(myStatus===key?'bg-ink text-paper':'border-ink/25')}>{t(ar,en)}</button>)}</div>
          {cap>0&&index<0&&conflict&&<p className="mb-2 text-xs font-semibold text-rust">{t('يتعارض مع حجزك الحالي في نفس الوقت — الحجز هنا سيبدّله','Choosing this track will replace your current booking.')}</p>}
          {x.tab==='tournaments'?<Link className="inline-flex items-center gap-2 py-3 font-bold text-wine" to="/schedule?tab=tournaments">{t('افتح المسابقات','Open competitions')}<ArrowUpRight size={16}/></Link>:cap>0?<button className="mb-4 min-h-11 bg-wine px-4 font-bold text-white disabled:opacity-50" disabled={!user||reserve.isPending||pending||unavailable} onClick={()=>{if(isTrack&&index>=0&&!window.confirm(t('هل تريد إلغاء هذا الحجز؟','Cancel this booking?')))return;if(conflict&&index<0&&!window.confirm(t('لديك حجز في نفس الوقت؛ سيُلغى ويُحجز هذا بدلاً منه. متابعة؟','Replace your current track with this one? This can move you to the waitlist.')))return;reserve.mutate({id:x.id,existing:list[index]?.id,switchFrom:conflict?.id});}}>{unavailable?t('تعذر تحميل المقاعد','Seat list unavailable'):index>=0?(index<cap?t('ألغ الحجز','Cancel booking'):t('غادر قائمة الانتظار','Leave waitlist')):list.length>=cap?t('انضم لقائمة الانتظار','Join waitlist'):t('احجز مقعدًا','Book a seat')}</button>:null}
          <ActivityParticipants scheduleItemId={x.id}/><RatingWidget targetType="schedule_item" targetId={x.id} />
        </div>}
      </article>})}
    {!program&&<details className="border-y border-ink/25"><summary className="cursor-pointer py-4 font-bold">{t('أوقات المجموعات','Group hours')}</summary><GroupTab/></details>}
  </section>;
}
