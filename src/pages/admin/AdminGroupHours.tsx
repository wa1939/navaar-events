import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Save, Clock3, Sparkles, Dumbbell, Heart } from 'lucide-react';
import { toast } from 'sonner';

type Row = {
  id?: string;
  name_ar: string;
  name_en: string;
  time_ar: string;
  time_en: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
};

const iconOptions = [
  { value: 'clock', Icon: Clock3 },
  { value: 'sparkles', Icon: Sparkles },
  { value: 'dumbbell', Icon: Dumbbell },
  { value: 'heart', Icon: Heart },
];

const empty: Row = {
  name_ar: '', name_en: '', time_ar: '', time_en: '', icon: 'sparkles', sort_order: 0, is_active: true,
};

const AdminGroupHours: React.FC = () => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Row | null>(null);

  const { data: items } = useQuery({
    queryKey: ['admin_group_hours'],
    queryFn: async () => {
      const { data, error } = await supabase.from('group_hours' as any).select('*').order('sort_order');
      if (error) throw error;
      return data as any as Row[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (item: Row) => {
      if (item.id) {
        const { id, ...rest } = item;
        const { error } = await supabase.from('group_hours' as any).update(rest).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('group_hours' as any).insert(item);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_group_hours'] });
      qc.invalidateQueries({ queryKey: ['group_hours'] });
      setEditing(null);
      toast.success(t('تم الحفظ', 'Saved'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('group_hours' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_group_hours'] });
      qc.invalidateQueries({ queryKey: ['group_hours'] });
      toast.success(t('تم الحذف', 'Deleted'));
    },
  });

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4 max-w-3xl">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">{t('أوقات المجموعات', 'Group hours')}</h1>
          <Button onClick={() => setEditing({ ...empty, sort_order: (items?.length || 0) + 1 })} size="sm" className="bg-wine text-primary-foreground">
            <Plus className="w-4 h-4 mr-1" /> {t('إضافة', 'Add')}
          </Button>
        </div>

        {editing && (
          <div className="bg-card rounded-2xl p-4 border-2 border-primary/30 shadow-elevated space-y-3">
            <Input placeholder={t('الاسم بالعربية', 'Name (Arabic)')} value={editing.name_ar} onChange={e => setEditing({ ...editing, name_ar: e.target.value })} />
            <Input placeholder={t('الاسم بالإنجليزية', 'Name (English)')} value={editing.name_en} onChange={e => setEditing({ ...editing, name_en: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder={t('الوقت بالعربية', 'Time (Arabic)')} value={editing.time_ar} onChange={e => setEditing({ ...editing, time_ar: e.target.value })} />
              <Input placeholder={t('الوقت بالإنجليزية', 'Time (English)')} value={editing.time_en} onChange={e => setEditing({ ...editing, time_en: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2 items-center">
              <div>
                <p className="text-xs font-semibold mb-1.5">{t('الأيقونة', 'Icon')}</p>
                <div className="flex gap-2">
                  {iconOptions.map(({ value, Icon }) => (
                    <button key={value} type="button" onClick={() => setEditing({ ...editing, icon: value })}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border-2 ${editing.icon === value ? 'border-primary bg-primary/10' : 'border-border'}`}>
                      <Icon className="w-5 h-5" />
                    </button>
                  ))}
                </div>
              </div>
              <Input type="number" placeholder={t('الترتيب', 'Sort')} value={editing.sort_order} onChange={e => setEditing({ ...editing, sort_order: parseInt(e.target.value) || 0 })} />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={editing.is_active} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} />
              {t('مفعّل', 'Active')}
            </label>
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
            const Icon = iconOptions.find(o => o.value === item.icon)?.Icon || Sparkles;
            return (
              <div key={item.id} className="bg-card rounded-xl p-3 border border-border shadow-card flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blush/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-wine" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{item.name_ar}</p>
                  <p className="text-xs text-muted-foreground truncate">{item.name_en} · {item.time_en}</p>
                </div>
                {!item.is_active && <span className="text-[10px] text-muted-foreground">{t('غير مفعّل', 'inactive')}</span>}
                <div className="flex gap-1">
                  <button onClick={() => setEditing(item)} className="p-1.5 rounded-lg bg-primary/10 text-primary"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => item.id && deleteMutation.mutate(item.id)} className="p-1.5 rounded-lg bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminGroupHours;
