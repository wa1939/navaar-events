import { EVENT } from '@/config/app';
import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Save, UtensilsCrossed, Sparkles, Users, ChevronDown, ChevronUp, User } from 'lucide-react';
import { toast } from 'sonner';

type Row = {
  id?: string;
  slug: string;
  name_ar: string;
  name_en: string;
  cuisine_ar: string | null;
  cuisine_en: string | null;
  highlights_ar: string | null;
  highlights_en: string | null;
  price_range: string | null;
  zone: string | null;
  capacity: number;
  nightly_quota: number;
  is_exclusive: boolean;
  requires_booking: boolean;
  is_active: boolean;
  sort_order: number;
};

const empty: Row = {
  slug: '', name_ar: '', name_en: '',
  cuisine_ar: '', cuisine_en: '',
  highlights_ar: '', highlights_en: '',
  price_range: '', zone: '',
  capacity: 54, nightly_quota: 54,
  is_exclusive: false, requires_booking: true, is_active: true, sort_order: 0,
};

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const AdminRestaurants: React.FC = () => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Row | null>(null);
  const [openGuestsKey, setOpenGuestsKey] = useState<string | null>(null);

  const { data: items } = useQuery({
    queryKey: ['admin_restaurants'],
    queryFn: async () => {
      const { data, error } = await supabase.from('restaurants').select('*').order('sort_order');
      if (error) throw error;
      return data as Row[];
    },
  });

  const { data: counts } = useQuery({
    queryKey: ['admin_restaurant_counts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('restaurant_reservations').select('restaurant_id, day_num');
      if (error) throw error;
      const map: Record<string, Record<number, number>> = {};
      (data || []).forEach((r: any) => {
        map[r.restaurant_id] = map[r.restaurant_id] || {};
        map[r.restaurant_id][r.day_num] = (map[r.restaurant_id][r.day_num] || 0) + 1;
      });
      return map;
    },
  });

  const { data: guestsByDay } = useQuery({
    queryKey: ['admin_restaurant_guests', openGuestsKey],
    enabled: !!openGuestsKey,
    queryFn: async () => {
      const [restaurantId, dayStr] = openGuestsKey!.split('::');
      const day_num = parseInt(dayStr);
      const { data: rows, error } = await supabase
        .from('restaurant_reservations')
        .select('user_id, meal, created_at')
        .eq('restaurant_id', restaurantId)
        .eq('day_num', day_num);
      if (error) throw error;
      const ids = [...new Set((rows || []).map((r: any) => r.user_id))];
      if (ids.length === 0) return [];
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name_ar, full_name_en, phone, avatar_url')
        .in('id', ids);
      const pmap: Record<string, any> = {};
      (profs || []).forEach((p: any) => { pmap[p.id] = p; });
      return (rows || []).map((r: any) => ({ ...r, profile: pmap[r.user_id] || null }));
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (item: Row) => {
      const payload = { ...item, slug: item.slug || slugify(item.name_en || item.name_ar) };
      if (item.id) {
        const { id, ...rest } = payload;
        const { error } = await supabase.from('restaurants').update(rest).eq('id', id);
        if (error) throw error;
      } else {
        const { id, ...rest } = payload;
        const { error } = await supabase.from('restaurants').insert(rest);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_restaurants'] });
      qc.invalidateQueries({ queryKey: ['restaurants'] });
      setEditing(null);
      toast.success(t('تم الحفظ', 'Saved'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('restaurant_reservations').delete().eq('restaurant_id', id);
      const { error } = await supabase.from('restaurants').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_restaurants'] });
      qc.invalidateQueries({ queryKey: ['restaurants'] });
      qc.invalidateQueries({ queryKey: ['admin_restaurant_counts'] });
      toast.success(t('تم الحذف', 'Deleted'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4 max-w-3xl">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5" /> {t('المطاعم', 'Restaurants')}
          </h1>
          <Button
            onClick={() => setEditing({ ...empty, sort_order: (items?.length || 0) + 1 })}
            size="sm"
            className="bg-wine text-primary-foreground"
          >
            <Plus className="w-4 h-4 mr-1" /> {t('إضافة مطعم', 'Add')}
          </Button>
        </div>

        {editing && (
          <div className="bg-card rounded-2xl p-4 border-2 border-primary/30 shadow-elevated space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder={t('الاسم بالعربية', 'Name (Arabic)')} value={editing.name_ar} onChange={e => setEditing({ ...editing, name_ar: e.target.value })} />
              <Input placeholder={t('الاسم بالإنجليزية', 'Name (English)')} value={editing.name_en} onChange={e => setEditing({ ...editing, name_en: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder={t('نوع المطبخ بالعربية', 'Cuisine (Arabic)')} value={editing.cuisine_ar || ''} onChange={e => setEditing({ ...editing, cuisine_ar: e.target.value })} />
              <Input placeholder={t('نوع المطبخ بالإنجليزية', 'Cuisine (English)')} value={editing.cuisine_en || ''} onChange={e => setEditing({ ...editing, cuisine_en: e.target.value })} />
            </div>
            <Textarea placeholder={t('وصف بالعربية', 'Highlights (Arabic)')} value={editing.highlights_ar || ''} onChange={e => setEditing({ ...editing, highlights_ar: e.target.value })} rows={2} />
            <Textarea placeholder={t('وصف بالإنجليزية', 'Highlights (English)')} value={editing.highlights_en || ''} onChange={e => setEditing({ ...editing, highlights_en: e.target.value })} rows={2} />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <p className="text-[10px] font-semibold mb-1 text-muted-foreground">{t('السعة', 'Capacity')}</p>
                <Input type="number" value={editing.capacity} onChange={e => setEditing({ ...editing, capacity: parseInt(e.target.value) || 0 })} />
              </div>
              <div>
                <p className="text-[10px] font-semibold mb-1 text-muted-foreground">{t('حصة الليلة', 'Nightly quota')}</p>
                <Input type="number" value={editing.nightly_quota} onChange={e => setEditing({ ...editing, nightly_quota: parseInt(e.target.value) || 0 })} />
              </div>
              <div>
                <p className="text-[10px] font-semibold mb-1 text-muted-foreground">{t('الترتيب', 'Sort')}</p>
                <Input type="number" value={editing.sort_order} onChange={e => setEditing({ ...editing, sort_order: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder={t('المنطقة', 'Zone')} value={editing.zone || ''} onChange={e => setEditing({ ...editing, zone: e.target.value })} />
              <Input placeholder={t('السعر', 'Price range')} value={editing.price_range || ''} onChange={e => setEditing({ ...editing, price_range: e.target.value })} />
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editing.is_exclusive} onChange={e => setEditing({ ...editing, is_exclusive: e.target.checked, requires_booking: e.target.checked ? false : editing.requires_booking })} />
                {t('حصري للمجموعة (بدون حجز)', 'Group exclusive (no booking)')}
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editing.requires_booking} onChange={e => setEditing({ ...editing, requires_booking: e.target.checked })} disabled={editing.is_exclusive} />
                {t('يتطلب حجز', 'Requires booking')}
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editing.is_active} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} />
                {t('مفعّل', 'Active')}
              </label>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => saveMutation.mutate(editing)} disabled={saveMutation.isPending} className="flex-1">
                <Save className="w-4 h-4 mr-1" /> {t('حفظ', 'Save')}
              </Button>
              <Button variant="outline" onClick={() => setEditing(null)}>{t('إلغاء', 'Cancel')}</Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {items?.map(item => {
            const c = counts?.[item.id!] || {};
            const total = Object.values(c).reduce((a, b) => a + b, 0);
            return (
              <div key={item.id} className="bg-card rounded-xl p-3 border border-border shadow-card">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${item.is_exclusive ? 'bg-blush/20 text-wine' : 'bg-primary/10 text-primary'}`}>
                    {item.is_exclusive ? <Sparkles className="w-5 h-5" /> : <UtensilsCrossed className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold truncate">{item.name_ar}</p>
                      {item.is_exclusive && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-secondary/20 text-secondary">{t('حصري', 'Exclusive')}</span>}
                      {!item.is_active && <span className="text-[9px] text-muted-foreground">{t('غير مفعّل', 'inactive')}</span>}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{item.name_en} · {item.cuisine_ar || ''}</p>
                    <p className="text-[10px] text-muted-foreground flex items-center gap-2 mt-0.5">
                      <Users className="w-3 h-3" /> {t(`السعة ${item.capacity} · حصة/ليلة ${item.nightly_quota}`, `Cap ${item.capacity} · Nightly ${item.nightly_quota}`)}
                      {!item.is_exclusive && total > 0 && <span className="text-primary font-semibold">· {t(`محجوز ${total}`, `${total} booked`)}</span>}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditing(item)} className="p-1.5 rounded-lg bg-primary/10 text-primary"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => {
                      if (confirm(t('سيتم حذف المطعم وجميع حجوزاته. متأكد؟', 'Restaurant and all its reservations will be deleted. Continue?'))) {
                        if (item.id) deleteMutation.mutate(item.id);
                      }
                    }} className="p-1.5 rounded-lg bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>

                {!item.is_exclusive && (
                  <div className="mt-3 pt-3 border-t border-border flex flex-wrap gap-1.5">
                    {Array.from({length:EVENT.days},(_,i)=>i+1).map(day => {
                      const n = c[day] || 0;
                      const key = `${item.id}::${day}`;
                      const isOpen = openGuestsKey === key;
                      return (
                        <button
                          key={day}
                          onClick={() => setOpenGuestsKey(isOpen ? null : key)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                            n > 0 ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                          } ${isOpen ? 'ring-2 ring-primary/40' : ''}`}
                        >
                          <span>{t(`ليلة ${day}`, `Night ${day}`)}</span>
                          <span className="opacity-80">· {n}</span>
                          {n > 0 && (isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {openGuestsKey?.startsWith(`${item.id}::`) && (
                  <div className="mt-2 bg-muted/40 rounded-xl p-2 space-y-1 max-h-72 overflow-y-auto">
                    {(!guestsByDay || guestsByDay.length === 0) ? (
                      <p className="text-[11px] text-muted-foreground text-center py-3">{t('لا يوجد حجوزات', 'No reservations')}</p>
                    ) : (
                      guestsByDay.map((r: any) => {
                        const ar = r.profile?.full_name_ar || r.profile?.full_name_en || '';
                        const en = r.profile?.full_name_en || r.profile?.full_name_ar || '';
                        return (
                          <div key={r.user_id} className="flex items-center gap-2 px-2 py-1.5 bg-background rounded-lg">
                            {r.profile?.avatar_url ? (
                              <img src={r.profile.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-foreground/10 flex items-center justify-center">
                                <User className="w-3.5 h-3.5 opacity-60" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-[12px] font-semibold truncate">{t(ar, en) || t('ضيف', 'Guest')}</p>
                              {r.profile?.phone && <p className="text-[10px] text-muted-foreground truncate">{r.profile.phone}</p>}
                            </div>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">{r.meal}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminRestaurants;
