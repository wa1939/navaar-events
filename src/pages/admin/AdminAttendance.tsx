import { EVENT } from '@/config/app';
import React, { useState, useCallback, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import AdminLayout from '@/components/AdminLayout';
import QRScanner from '@/components/QRScanner';
import { CheckCircle2, AlertTriangle, Clock, QrCode, Users, ChevronDown, ChevronUp, MapPin, Search, Star, Trophy, PanelsTopLeft, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const AdminAttendance: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [search, setSearch] = useState('');
  const [viewGuestId, setViewGuestId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'priority' | 'mandatory' | 'tournaments' | 'experiences' | 'all'>('priority');

  // Get unique days
  const { data: allDays } = useQuery({
    queryKey: ['admin_schedule_days'],
    queryFn: async () => {
      const { data, error } = await supabase.from('schedule_items').select('day_num').eq('is_active', true);
      if (error) throw error;
      return [...new Set(data.map(d => d.day_num))].sort();
    },
  });

  // Schedule items for selected day with registration counts
  const { data: scheduleItems } = useQuery({
    queryKey: ['admin_attendance_schedule', selectedDay],
    queryFn: async () => {
      const { data: items, error } = await supabase
        .from('schedule_items').select('*').eq('day_num', selectedDay).eq('is_active', true).order('time');
      if (error) throw error;
      const ids = (items || []).map(i => i.id);
      if (ids.length === 0) return [];

      // For tournament-tab items, find sibling schedule_items across all days with same title
      // (e.g. Volleyball appears on both Day 2 and Day 3 but is one tournament).
      const tournamentTitles = (items || []).filter((i: any) => i.tab === 'tournaments').map((i: any) => i.title_en);
      const titleToSiblingIds = new Map<string, string[]>();
      if (tournamentTitles.length > 0) {
        const { data: siblings } = await supabase
          .from('schedule_items')
          .select('id, title_en')
          .eq('tab', 'tournaments')
          .in('title_en', tournamentTitles);
        (siblings || []).forEach((s: any) => {
          const arr = titleToSiblingIds.get(s.title_en) || [];
          arr.push(s.id);
          titleToSiblingIds.set(s.title_en, arr);
        });
      }
      const allLookupIds = Array.from(new Set([
        ...ids,
        ...Array.from(titleToSiblingIds.values()).flat(),
      ]));

      const [goingRes, regRes, attRes, tourRes, roster] = await Promise.all([
        supabase.from('guest_activity_status').select('schedule_item_id, user_id').in('schedule_item_id', allLookupIds).eq('status', 'going'),
        supabase.from('tournament_registrations').select('schedule_item_id, user_id').in('schedule_item_id', allLookupIds),
        supabase.from('attendance_log').select('schedule_item_id, user_id').in('schedule_item_id', ids),
        supabase.from('tournaments').select('schedule_item_id, tournament_participants(user_id)').in('schedule_item_id', allLookupIds),
        // Same population as the required-session checklist, without downloading profiles.
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
      ]);
      if (roster.error) throw roster.error;
      const countBy = (rows: any[] | null) => {
        const m = new Map<string, Set<string>>();
        (rows || []).forEach((r: any) => {
          if (!m.has(r.schedule_item_id)) m.set(r.schedule_item_id, new Set());
          m.get(r.schedule_item_id)!.add(r.user_id || Math.random().toString());
        });
        return m;
      };
      const goingMap = countBy(goingRes.data as any);
      const regMap = countBy(regRes.data as any);
      const attMap = countBy(attRes.data as any);
      const tourMap = new Map<string, Set<string>>();
      (tourRes.data || []).forEach((t: any) => {
        const set = tourMap.get(t.schedule_item_id) || new Set<string>();
        (t.tournament_participants || []).forEach((p: any) => p.user_id && set.add(p.user_id));
        tourMap.set(t.schedule_item_id, set);
      });

      const collectAcrossSiblings = (item: any, m: Map<string, Set<string>>): Set<string> => {
        if (item.tab !== 'tournaments') return m.get(item.id) || new Set<string>();
        const sibs = titleToSiblingIds.get(item.title_en) || [item.id];
        const merged = new Set<string>();
        sibs.forEach(sid => (m.get(sid) || new Set<string>()).forEach(u => merged.add(u)));
        return merged;
      };

      return (items || []).map(it => {
        const ids = new Set<string>([
          ...Array.from(collectAcrossSiblings(it, goingMap)),
          ...Array.from(collectAcrossSiblings(it, regMap)),
          ...Array.from(collectAcrossSiblings(it, tourMap)),
        ]);
        const isReservedExperience = !!it.is_organizer_reserved || it.agenda_class === 'reserved' || !!it.max_capacity;
        const isMandatory = (!!it.is_mandatory || it.agenda_class === 'mandatory') && !isReservedExperience;
        return {
          ...it,
          _registered: isMandatory ? (roster.count ?? 0) : ids.size,
          _present: (attMap.get(it.id) || new Set()).size,
        } as any;
      });
    },
  });

  // Guests for selected activity:
  // - For mandatory activities → ALL profiles (everyone is expected)
  // - For optional activities → only those who marked "going"
  const { data: guestStatuses } = useQuery({
    queryKey: ['admin_guest_statuses', selectedItemId],
    enabled: !!selectedItemId,
    queryFn: async () => {
      const item = (await supabase.from('schedule_items').select('is_mandatory, agenda_class, is_organizer_reserved, max_capacity').eq('id', selectedItemId!).maybeSingle()).data;
      const isReservedExperience = !!item?.is_organizer_reserved || item?.agenda_class === 'reserved' || !!item?.max_capacity;
      const isMandatory = (!!item?.is_mandatory || item?.agenda_class === 'mandatory') && !isReservedExperience;
      const capacity = item?.max_capacity ?? null;
      if (isMandatory) {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name_en, full_name_ar, email, phone');
        if (error) throw error;
        return (data || []).map((p: any) => ({
          id: p.id,
          user_id: p.id,
          status: 'going',
          profiles: p,
          is_waitlist: false,
          reg_index: null,
        }));
      }
      // Find sibling schedule_items (same tournament across days) for tournament-tab items
      const { data: itemFull } = await supabase.from('schedule_items').select('id, tab, title_en').eq('id', selectedItemId!).maybeSingle();
      let lookupItemIds: string[] = [selectedItemId!];
      let tournamentIds: string[] = [];
      if (itemFull?.tab === 'tournaments' && itemFull?.title_en) {
        const { data: sibs } = await supabase
          .from('schedule_items')
          .select('id')
          .eq('tab', 'tournaments')
          .eq('title_en', itemFull.title_en);
        lookupItemIds = (sibs || []).map((s: any) => s.id);
        const { data: tours } = await supabase.from('tournaments').select('id').in('schedule_item_id', lookupItemIds);
        tournamentIds = (tours || []).map((t: any) => t.id);
      } else {
        const tour = await supabase.from('tournaments').select('id').eq('schedule_item_id', selectedItemId!).maybeSingle();
        if (tour.data?.id) tournamentIds = [tour.data.id];
      }

      const [statusRes, regRes, partRes] = await Promise.all([
        supabase
          .from('guest_activity_status')
          .select('user_id, updated_at')
          .in('schedule_item_id', lookupItemIds)
          .eq('status', 'going'),
        supabase
          .from('tournament_registrations')
          .select('user_id, registered_at')
          .in('schedule_item_id', lookupItemIds)
          .order('registered_at', { ascending: true }),
        tournamentIds.length > 0
          ? supabase.from('tournament_participants').select('user_id, team_id, is_free_agent, registered_at, tournament_teams(name)').in('tournament_id', tournamentIds)
          : Promise.resolve({ data: [], error: null } as any),
      ]);
      if (statusRes.error) throw statusRes.error;
      if (regRes.error) throw regRes.error;
      if ((partRes as any).error) throw (partRes as any).error;
      const teamByUser = new Map<string, { name: string | null; isFreeAgent: boolean }>();
      ((partRes as any).data || []).forEach((p: any) => {
        teamByUser.set(p.user_id, {
          name: p.tournament_teams?.name || null,
          isFreeAgent: !!p.is_free_agent,
        });
      });

      // Build registration order (earliest timestamp per user across sources)
      const firstSeen = new Map<string, string>();
      const consider = (uid: string, ts: string | null | undefined) => {
        if (!uid) return;
        const t = ts || new Date().toISOString();
        const cur = firstSeen.get(uid);
        if (!cur || t < cur) firstSeen.set(uid, t);
      };
      (regRes.data || []).forEach((r: any) => consider(r.user_id, r.registered_at));
      (statusRes.data || []).forEach((r: any) => consider(r.user_id, r.updated_at));
      ((partRes as any).data || []).forEach((r: any) => consider(r.user_id, r.registered_at));

      const userIds = Array.from(firstSeen.keys());
      if (userIds.length === 0) return [];
      const orderedIds = [...userIds].sort((a, b) => (firstSeen.get(a)! < firstSeen.get(b)! ? -1 : 1));
      const indexByUser = new Map(orderedIds.map((u, i) => [u, i]));

      const { data: profiles, error: pErr } = await supabase
        .from('profiles')
        .select('id, full_name_en, full_name_ar, email, phone')
        .in('id', userIds);
      if (pErr) throw pErr;
      const rows = (profiles || []).map((p: any) => {
        const idx = indexByUser.get(p.id) ?? 0;
        const isWaitlist = capacity != null && idx >= capacity;
        return {
          id: p.id,
          user_id: p.id,
          status: 'going',
          profiles: p,
          team_name: teamByUser.get(p.id)?.name || null,
          is_free_agent: teamByUser.get(p.id)?.isFreeAgent || false,
          reg_index: idx,
          is_waitlist: isWaitlist,
          registered_at: firstSeen.get(p.id) || null,
        };
      });
      rows.sort((a, b) => (a.reg_index ?? 0) - (b.reg_index ?? 0));
      return rows;
    },
  });

  // Attendance logs for selected activity
  const { data: attendanceLogs } = useQuery({
    queryKey: ['admin_attendance_logs', selectedItemId],
    enabled: !!selectedItemId,
    queryFn: async () => {
      const { data, error } = await supabase.from('attendance_log').select('*').eq('schedule_item_id', selectedItemId!);
      if (error) throw error;
      return data;
    },
  });

  // Full attendance journey for a specific guest
  const { data: guestJourney } = useQuery({
    queryKey: ['admin_guest_journey', viewGuestId],
    enabled: !!viewGuestId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_log')
        .select('*, schedule_items(title_en, title_ar, time, end_time, day_num, location)')
        .eq('user_id', viewGuestId!)
        .order('checked_in_at', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: viewGuestProfile } = useQuery({
    queryKey: ['admin_guest_profile_mini', viewGuestId],
    enabled: !!viewGuestId,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', viewGuestId!).single();
      if (error) throw error;
      return data;
    },
  });

  const checkInMutation = useMutation({
    mutationFn: async ({ userId, scheduleItemId }: { userId: string; scheduleItemId: string }) => {
      const { error } = await supabase.from('attendance_log').upsert({
        user_id: userId,
        schedule_item_id: scheduleItemId,
        checked_in_by: user!.id,
      }, { onConflict: 'user_id,schedule_item_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_attendance_logs'] });
      qc.invalidateQueries({ queryKey: ['admin_guest_journey'] });
      toast.success(t('تم تسجيل الحضور', 'Checked in'));
    },
  });

  const handleQRScan = useCallback((data: string) => {
    if (!selectedItemId) {
      toast.error(t('اختر النشاط أولاً', 'Select an activity first'));
      setShowScanner(false);
      return;
    }
    try {
      const parsed = JSON.parse(data);
      if (parsed.type === 'navaar-checkin' && parsed.userId) {
        checkInMutation.mutate({ userId: parsed.userId, scheduleItemId: selectedItemId });
        // keep scanner open for continuous check-ins
      } else {
        toast.error(t('QR غير صالح', 'Invalid QR code'));
      }
    } catch {
      toast.error(t('QR غير صالح', 'Invalid QR code'));
    }
  }, [selectedItemId, checkInMutation, t]);

  // Realtime: auto-refresh attendance logs
  useEffect(() => {
    const channel = supabase
      .channel('attendance_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_log' }, () => {
        qc.invalidateQueries({ queryKey: ['admin_attendance_logs'] });
        qc.invalidateQueries({ queryKey: ['admin_guest_journey'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  const checkedInIds = new Set(attendanceLogs?.map(a => a.user_id) || []);
  const days = allDays?.length ? allDays : Array.from({length:EVENT.days},(_,i)=>i+1);
  const selectedItem = scheduleItems?.find(i => i.id === selectedItemId);

  // Categorize an item into one or more filter buckets (overlapping allowed)
  const bucketsOf = (it: any): Array<'mandatory' | 'tournaments' | 'experiences' | 'other'> => {
    const b: Array<'mandatory' | 'tournaments' | 'experiences' | 'other'> = [];
    if (it.is_mandatory || it.agenda_class === 'mandatory') b.push('mandatory');
    if (it.tab === 'tournaments') b.push('tournaments');
    // Experiences: programme sessions, including group bookings
    if (
      it.tab === 'program' &&
      (it.category === 'experience' || it.category === 'tour' || it.is_organizer_reserved || it.agenda_class === 'reserved')
    ) b.push('experiences');
    if (b.length === 0) b.push('other');
    return b;
  };
  const bucketOf = (it: any) => bucketsOf(it)[0];

  const filteredItems = (scheduleItems || []).filter((it: any) => {
    const bs = bucketsOf(it);
    if (filter === 'all') return true;
    if (filter === 'priority') return bs.some(x => x !== 'other');
    return bs.includes(filter as any);
  });

  // Filter guests
  const filteredGuests = guestStatuses?.filter((gs: any) =>
    !search ||
    gs.profiles?.full_name_en?.toLowerCase().includes(search.toLowerCase()) ||
    gs.profiles?.full_name_ar?.includes(search) ||
    gs.profiles?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">{t('تتبع الحضور', 'Attendance Tracker')}</h1>
        </div>

        {/* Day tabs */}
        <div className="flex gap-2">
          {days.map(d => (
            <button key={d} onClick={() => { setSelectedDay(d); setSelectedItemId(null); setViewGuestId(null); }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${selectedDay === d ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {t(`يوم ${d}`, `Day ${d}`)}
            </button>
          ))}
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-2">
          {([
            { key: 'priority', label: t('الأهم', 'Priority'), icon: Star },
            { key: 'mandatory', label: t('إلزامي', 'Mandatory'), icon: AlertTriangle },
            { key: 'tournaments', label: t('بطولات', 'Tournaments'), icon: Trophy },
            { key: 'experiences', label: t('تجارب', 'Experiences'), icon: PanelsTopLeft },
            { key: 'all', label: t('الكل', 'All'), icon: LayoutGrid },
          ] as const).map(f => {
            const Icon = f.icon;
            const active = filter === f.key;
            const count = (scheduleItems || []).filter((it: any) => {
              const bs = bucketsOf(it);
              if (f.key === 'all') return true;
              if (f.key === 'priority') return bs.some(x => x !== 'other');
              return bs.includes(f.key as any);
            }).length;
            return (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all border ${active ? 'bg-primary text-primary-foreground border-primary shadow-card' : 'bg-card text-muted-foreground border-border hover:border-primary/40'}`}>
                <Icon className="w-3 h-3" />
                {f.label}
                <span className={`text-[10px] px-1.5 rounded-full ${active ? 'bg-primary-foreground/20' : 'bg-muted'}`}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Activity list */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">{t('اختر النشاط لعرض الحضور أو امسح QR مباشرة', 'Select an activity to view attendance or scan QR directly')}</p>
          {filteredItems.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-6">{t('لا توجد فعاليات في هذا التصنيف', 'No activities in this filter')}</p>
          )}
          {filteredItems.map((item: any) => {
            const isSelected = selectedItemId === item.id;
            const bucket = bucketOf(item);
            const bucketMeta: Record<string, { label: [string, string]; cls: string; Icon: any }> = {
              mandatory: { label: ['إلزامي', 'Mandatory'], cls: 'bg-red-50 text-red-600 border-red-200', Icon: AlertTriangle },
              tournaments: { label: ['بطولة', 'Tournament'], cls: 'bg-amber-50 text-amber-600 border-amber-200', Icon: Trophy },
              experiences: { label: ['تجربة', 'Experience'], cls: 'bg-blue-50 text-blue-600 border-blue-200', Icon: PanelsTopLeft },
              other: { label: ['نشاط', 'Activity'], cls: 'bg-muted text-muted-foreground border-border', Icon: Star },
            };
            const meta = bucketMeta[bucket];
            const BIcon = meta.Icon;
            const cap = item.max_capacity || null;
            const reg = item._registered ?? 0;
            const present = item._present ?? 0;
            return (
              <div key={item.id}
                className={`bg-card rounded-xl border shadow-card transition-all ${isSelected ? 'border-primary border-2 ring-2 ring-primary/20' : 'border-border'}`}>
                <div className="flex items-stretch">
                  <button onClick={() => { setSelectedItemId(item.id); setViewGuestId(null); }}
                    className="flex-1 text-start p-3 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${meta.cls}`}>
                        <BIcon className="w-2.5 h-2.5" />{t(meta.label[0], meta.label[1])}
                      </span>
                      <Clock className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <span className="text-xs font-bold text-primary whitespace-nowrap">{item.time}{item.end_time ? `–${item.end_time}` : ''}</span>
                      <span className="text-sm font-semibold flex-1 truncate min-w-0">{item.title_en}</span>
                      {isSelected ? <ChevronUp className="w-3.5 h-3.5 text-primary" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 ps-1 text-[10px]">
                      <span className="inline-flex items-center gap-1 font-bold text-foreground">
                        <Users className="w-3 h-3" />{reg}{cap ? `/${cap}` : ''} {t('مسجّل', 'registered')}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-green-600">
                        <CheckCircle2 className="w-3 h-3" />{present} {t('حاضر', 'present')}
                      </span>
                      {item.location && <span className="text-muted-foreground truncate">• {item.location}</span>}
                    </div>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItemId(item.id);
                      setViewGuestId(null);
                      setShowScanner(true);
                    }}
                    className="px-3 my-2 me-2 rounded-lg bg-wine text-primary-foreground flex items-center gap-1.5 text-xs font-bold flex-shrink-0"
                    aria-label={t('مسح QR', 'Scan QR')}
                  >
                    <QrCode className="w-4 h-4" />
                    <span className="hidden sm:inline">{t('مسح', 'Scan')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected activity panel */}
        {selectedItemId && selectedItem && (
          <div className="bg-card rounded-2xl p-4 border-2 border-primary/30 shadow-elevated space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">{selectedItem.title_en}</h3>
                <p className="text-xs text-muted-foreground">{selectedItem.time}{selectedItem.end_time ? ` – ${selectedItem.end_time}` : ''} {selectedItem.location ? `• ${selectedItem.location}` : ''}</p>
              </div>
              <Button onClick={() => setShowScanner(true)} size="sm" className="bg-wine text-primary-foreground">
                <QrCode className="w-4 h-4 mr-1" />{t('مسح QR', 'Scan QR')}
              </Button>
            </div>

            {/* Stats bar */}
            <div className="flex gap-2">
              <div className="flex-1 bg-green-50 border border-green-200 rounded-xl p-2 text-center">
                <p className="text-lg font-black text-green-600">{checkedInIds.size}</p>
                <p className="text-[10px] text-green-600 font-medium">{t('حاضر', 'Present')}</p>
              </div>
              <div className="flex-1 bg-orange-50 border border-orange-200 rounded-xl p-2 text-center">
                <p className="text-lg font-black text-orange-500">{(guestStatuses?.length || 0) - checkedInIds.size}</p>
                <p className="text-[10px] text-orange-500 font-medium">{t('غائب', 'Missing')}</p>
              </div>
              <div className="flex-1 bg-muted border border-border rounded-xl p-2 text-center">
                <p className="text-lg font-black text-foreground">{guestStatuses?.length || 0}</p>
                <p className="text-[10px] text-muted-foreground font-medium">{t('المتوقع', 'Expected')}</p>
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
              <Input placeholder={t('بحث عن ضيف...', 'Search guest...')} value={search} onChange={e => setSearch(e.target.value)} className="pl-9 text-xs h-9" />
            </div>

            {/* Guest list */}
            {filteredGuests?.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">{t('لا يوجد ضيوف', 'No guests found')}</p>
            )}

            <div className="space-y-1.5 max-h-[400px] overflow-y-auto">
              {filteredGuests?.map((gs: any) => {
                const isCheckedIn = checkedInIds.has(gs.user_id);
                return (
                  <div key={gs.id} className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${gs.is_waitlist ? 'border-yellow-300 bg-yellow-50' : !isCheckedIn ? 'border-orange-200 bg-orange-50/50' : 'border-green-200 bg-green-50'}`}>
                    {gs.reg_index != null && (
                      <span className="text-[10px] font-black text-muted-foreground w-6 text-center flex-shrink-0">#{gs.reg_index + 1}</span>
                    )}
                    <button onClick={() => setViewGuestId(gs.user_id)} className="flex-1 min-w-0 text-start">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-semibold truncate">{gs.profiles?.full_name_en || gs.profiles?.full_name_ar || gs.profiles?.email}</p>
                        {gs.is_waitlist && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-yellow-200 text-yellow-900 border border-yellow-300">
                            ⏳ {t('قائمة الانتظار', 'Waitlist')}
                          </span>
                        )}
                        {gs.team_name && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                            🏆 {gs.team_name}
                          </span>
                        )}
                        {gs.is_free_agent && !gs.team_name && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                            {t('بدون فريق', 'Free agent')}
                          </span>
                        )}
                      </div>
                      {gs.profiles?.phone && <p className="text-[10px] text-muted-foreground">{gs.profiles.phone}</p>}
                    </button>
                    {!isCheckedIn ? (
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="flex items-center gap-1 text-[10px] text-orange-500 font-bold">
                          <AlertTriangle className="w-3 h-3" />{t('غائب', 'Missing')}
                        </span>
                        <button onClick={() => checkInMutation.mutate({ userId: gs.user_id, scheduleItemId: selectedItemId! })}
                          className="px-2 py-1 rounded-lg bg-primary text-primary-foreground text-[10px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />{t('تسجيل', 'Check in')}
                        </button>
                      </div>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-green-600 font-bold flex-shrink-0">
                        <CheckCircle2 className="w-3 h-3" />{t('حاضر', 'Present')}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Guest journey view */}
        {viewGuestId && viewGuestProfile && (
          <div className="bg-card rounded-2xl p-4 border border-border shadow-elevated space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-sm">{viewGuestProfile.full_name_en || viewGuestProfile.email}</p>
                  <p className="text-xs text-muted-foreground">{viewGuestProfile.email}</p>
                </div>
              </div>
              <button onClick={() => setViewGuestId(null)} className="text-xs text-primary font-bold">{t('إغلاق', 'Close')}</button>
            </div>

            <h4 className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              {t('سجل الحضور', 'Attendance history')} ({guestJourney?.length || 0} {t('نشاط', 'activities')})
            </h4>

            {guestJourney?.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-3">{t('لم يسجل حضور لأي نشاط بعد', 'No check-ins yet')}</p>
            )}

            <div className="relative">
              {/* Timeline line */}
              {(guestJourney?.length || 0) > 1 && (
                <div className="absolute left-[18px] top-4 bottom-4 w-0.5 bg-primary/20" />
              )}
              <div className="space-y-2">
                {guestJourney?.map((log: any, i: number) => (
                  <div key={log.id} className="flex items-start gap-3 relative">
                    <div className="w-9 h-9 rounded-full bg-green-100 border-2 border-green-500 flex items-center justify-center flex-shrink-0 z-10">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    </div>
                    <div className="flex-1 bg-muted/50 rounded-xl p-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold">{log.schedule_items?.title_en || 'Activity'}</p>
                        <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-bold">
                          {t(`يوم ${log.schedule_items?.day_num}`, `Day ${log.schedule_items?.day_num}`)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                        <span className="text-[10px] text-muted-foreground">
                          {log.schedule_items?.time}{log.schedule_items?.end_time ? ` – ${log.schedule_items.end_time}` : ''}
                        </span>
                        <span className="text-[10px] font-semibold text-foreground">
                          📅 {new Date(log.checked_in_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' })}
                        </span>
                        {log.schedule_items?.location && (
                          <span className="text-[10px] text-muted-foreground">• {log.schedule_items.location}</span>
                        )}
                      </div>
                      <p className="text-[10px] text-green-600 mt-1">
                        ✓ {t('تم التسجيل', 'Checked in')} {new Date(log.checked_in_at).toLocaleString(undefined, { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {showScanner && <QRScanner onScan={handleQRScan} onClose={() => setShowScanner(false)} />}
    </AdminLayout>
  );
};

export default AdminAttendance;
