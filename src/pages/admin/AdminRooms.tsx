import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DoorOpen, Plus, Users, Lock, Unlock, Search, UserMinus } from 'lucide-react';
import { toast } from 'sonner';

const AdminRooms: React.FC = () => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [zone, setZone] = useState('');
  const [prefix, setPrefix] = useState('');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  const [blockingId, setBlockingId] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [search, setSearch] = useState('');

  const { data: rooms } = useQuery({
    queryKey: ['admin_rooms'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('room_inventory')
        .select('*, profiles(full_name_en, full_name_ar, email)')
        .order('room_number');
      if (error) throw error;
      return data;
    },
  });

  const addRangeMutation = useMutation({
    mutationFn: async () => {
      if (!zone) throw new Error('Zone required');
      const roomRows: { room_number: string; zone: string; is_assigned: boolean }[] = [];

      // Single room mode: only rangeStart provided (or rangeEnd empty)
      if (rangeStart && !rangeEnd) {
        roomRows.push({
          room_number: `${prefix}${rangeStart}`,
          zone,
          is_assigned: false,
        });
      } else {
        const start = parseInt(rangeStart);
        const end = parseInt(rangeEnd);
        if (isNaN(start) || isNaN(end) || end < start) throw new Error('Invalid range');
        for (let i = start; i <= end; i++) {
          roomRows.push({
            room_number: `${prefix}${i}`,
            zone,
            is_assigned: false,
          });
        }
      }

      const { error } = await supabase.from('room_inventory').insert(roomRows);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_rooms'] });
      setZone(''); setPrefix(''); setRangeStart(''); setRangeEnd('');
      toast.success(t('تمت إضافة المساحات', 'Spaces added'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteRoomMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('room_inventory').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_rooms'] });
      toast.success(t('تم الحذف', 'Deleted'));
    },
  });

  const blockRoomMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase
        .from('room_inventory')
        .update({ is_blocked: true, block_reason: reason || null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_rooms'] });
      setBlockingId(null);
      setBlockReason('');
      toast.success(t('تم قفل المساحة', 'Space blocked'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const unblockRoomMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('room_inventory')
        .update({ is_blocked: false, block_reason: null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_rooms'] });
      toast.success(t('تم فتح المساحة', 'Space unblocked'));
    },
  });

  const unassignRoomMutation = useMutation({
    mutationFn: async (room: any) => {
      const userId = room.assigned_to;
      const { error: e1 } = await supabase
        .from('room_inventory')
        .update({ is_assigned: false, assigned_to: null, assigned_at: null })
        .eq('id', room.id);
      if (e1) throw e1;
      if (userId) {
        const { error: e2 } = await supabase
          .from('profiles')
          .update({ room_number: null, room_zone: null })
          .eq('id', userId);
        if (e2) throw e2;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_rooms'] });
      toast.success(t('تم إلغاء التخصيص', 'Assignment cancelled'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const matchesSearch = (r: any) =>
    !search.trim() || r.room_number?.toLowerCase().includes(search.trim().toLowerCase());

  const assigned = (rooms?.filter(r => r.is_assigned) || []).filter(matchesSearch);
  const blocked = (rooms?.filter(r => !r.is_assigned && (r as any).is_blocked) || []).filter(matchesSearch);
  const available = (rooms?.filter(r => !r.is_assigned && !(r as any).is_blocked) || []).filter(matchesSearch);

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <DoorOpen className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-xl font-bold">{t('إدارة المساحات', 'Seats and spaces')}</h1>
            <p className="text-xs text-muted-foreground">
              {rooms?.length || 0} {t('مساحة', 'spaces')} · {assigned.length} {t('مخصصة', 'assigned')} · {available.length} {t('متاحة', 'available')} · {blocked.length} {t('مقفلة', 'blocked')}
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('بحث برقم المساحة...', 'Search by space number...')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Add room range */}
        <div className="bg-card rounded-2xl p-4 border-2 border-primary/20 shadow-elevated space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />
            {t('إضافة مساحة أو نطاق', 'Add Space or Range')}
          </h3>
          <p className="text-[11px] text-muted-foreground -mt-1">
            {t('اترك "إلى" فارغاً لإضافة مساحة واحدة فقط', 'Leave "To" empty to add a single space')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder={t('المنطقة (مثل: Zone 9)', 'Zone (e.g. Zone 9)')} value={zone} onChange={e => setZone(e.target.value)} />
            <Input placeholder={t('البادئة (اختياري)', 'Prefix (optional)')} value={prefix} onChange={e => setPrefix(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder={t('من / رقم المساحة', 'From / Space number')} value={rangeStart} onChange={e => setRangeStart(e.target.value)} />
            <Input placeholder={t('إلى (فارغ = مساحة واحدة)', 'To (empty = single)')} value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} />
          </div>
          <Button onClick={() => addRangeMutation.mutate()} disabled={addRangeMutation.isPending || !zone || !rangeStart}
            className="w-full bg-wine text-primary-foreground">
            <Plus className="w-4 h-4 mr-1" />
            {rangeEnd ? t('إضافة المساحات', 'Add Spaces') : t('إضافة مساحة واحدة', 'Add Single Space')}
          </Button>
        </div>

        {/* Assigned rooms */}
        {assigned.length > 0 && (
          <>
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              {t('المساحات المخصصة', 'Assigned Spaces')} ({assigned.length})
            </h3>
            <div className="space-y-2">
              {assigned.map((room: any) => (
                <div key={room.id} className="bg-card rounded-xl p-3 border border-primary/20 shadow-card flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <DoorOpen className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold">{room.room_number}</p>
                    <p className="text-xs text-muted-foreground">{room.zone}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-xs font-semibold">{room.profiles?.full_name_en || room.profiles?.email}</p>
                    <p className="text-[10px] text-muted-foreground">{room.profiles?.full_name_ar}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive border-destructive/30 hover:bg-destructive/10"
                    onClick={() => {
                      if (confirm(t('إلغاء تخصيص هذه المساحة؟', 'Cancel this space assignment?'))) {
                        unassignRoomMutation.mutate(room);
                      }
                    }}
                  >
                    <UserMinus className="w-3.5 h-3.5 mr-1" />
                    {t('إلغاء', 'Unassign')}
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Blocked rooms */}
        <h3 className="font-bold text-sm flex items-center gap-2">
          <Lock className="w-4 h-4 text-destructive" />
          {t('المساحات المقفلة (مستثناة من التوزيع)', 'Blocked Spaces (excluded from assignment)')} ({blocked.length})
        </h3>
        {blocked.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t('لا توجد مساحات مقفلة', 'No blocked spaces')}</p>
        ) : (
          <div className="space-y-2">
            {blocked.map((room: any) => (
              <div key={room.id} className="bg-card rounded-xl p-3 border border-destructive/30 shadow-card flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-destructive" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold">{room.room_number} <span className="text-xs text-muted-foreground font-normal">· {room.zone}</span></p>
                  {room.block_reason && <p className="text-xs text-muted-foreground truncate">{room.block_reason}</p>}
                </div>
                <Button size="sm" variant="outline" onClick={() => unblockRoomMutation.mutate(room.id)}>
                  <Unlock className="w-3.5 h-3.5 mr-1" />
                  {t('فتح', 'Unblock')}
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Available rooms */}
        <h3 className="font-bold text-sm">{t('المساحات المتاحة', 'Available Spaces')} ({available.length})</h3>
        <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
          {available.map((room: any) => (
            <div key={room.id} className="bg-card rounded-lg p-2 border border-border text-center space-y-1.5">
              <p className="text-xs font-bold">{room.room_number}</p>
              <p className="text-[9px] text-muted-foreground">{room.zone}</p>
              {blockingId === room.id ? (
                <div className="space-y-1">
                  <Input
                    autoFocus
                    placeholder={t('السبب (اختياري)', 'Reason (optional)')}
                    value={blockReason}
                    onChange={e => setBlockReason(e.target.value)}
                    className="h-7 text-[10px]"
                  />
                  <div className="flex gap-1">
                    <Button size="sm" className="flex-1 h-6 text-[10px]" onClick={() => blockRoomMutation.mutate({ id: room.id, reason: blockReason })}>
                      {t('قفل', 'Block')}
                    </Button>
                    <Button size="sm" variant="ghost" className="flex-1 h-6 text-[10px]" onClick={() => { setBlockingId(null); setBlockReason(''); }}>
                      {t('إلغاء', 'Cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-1">
                  <button
                    onClick={() => { setBlockingId(room.id); setBlockReason(''); }}
                    className="flex-1 text-[9px] py-1 rounded bg-destructive/10 text-destructive hover:bg-destructive/20 flex items-center justify-center gap-0.5"
                  >
                    <Lock className="w-2.5 h-2.5" />
                    {t('قفل', 'Block')}
                  </button>
                  <button
                    onClick={() => deleteRoomMutation.mutate(room.id)}
                    className="text-[9px] py-1 px-1.5 rounded bg-foreground/5 text-muted-foreground hover:bg-foreground/10"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminRooms;
