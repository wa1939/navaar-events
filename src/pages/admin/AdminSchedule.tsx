import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Save } from 'lucide-react';
import { toast } from 'sonner';
import type { TablesInsert } from '@/integrations/supabase/types';

const AdminSchedule: React.FC = () => {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'venue' | 'tournaments' | 'program'>('venue');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<TablesInsert<'schedule_items'>>>({});

  const { data: items } = useQuery({
    queryKey: ['admin_schedule', activeTab],
    queryFn: async () => {
      const { data, error } = await supabase.from('schedule_items').select('*').eq('tab', activeTab).order('day_num').order('time');
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (item: TablesInsert<'schedule_items'>) => {
      if (editingId) {
        const { error } = await supabase.from('schedule_items').update(item).eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('schedule_items').insert(item);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_schedule'] });
      setEditingId(null);
      setForm({});
      toast.success(t('تم الحفظ', 'Saved'));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('schedule_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin_schedule'] });
      toast.success(t('تم الحذف', 'Deleted'));
    },
  });

  const startEdit = (item: any) => { setEditingId(item.id); setForm(item); };
  const startNew = () => {
    setEditingId(null);
    setForm({ tab: activeTab, day_num: 1, time: '09:00', title_ar: '', title_en: '', agenda_class: 'optional', desc_ar: '', desc_en: '', location: '', end_time: '', category: '', zone: '', is_mandatory: false, is_organizer_reserved: false, is_paid: false, dont_miss: false, credit_eligible: false, max_capacity: undefined });
  };

  const tabs = [
    { key: 'venue' as const, label: t('أنشطة المكان', 'Venue sessions') },
    { key: 'tournaments' as const, label: t('البطولات', 'Tournaments') },
    { key: 'program' as const, label: t('البرنامج', 'Program') },
  ];

  const isEditing = form.title_ar !== undefined;

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">{t('إدارة الجدول', 'Schedule Management')}</h1>
          <Button onClick={startNew} size="sm" className="bg-wine text-primary-foreground">
            <Plus className="w-4 h-4 mr-1" /> {t('إضافة', 'Add')}
          </Button>
        </div>

        <div className="flex gap-2">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === tab.key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {tab.label}
            </button>
          ))}
        </div>

        {isEditing && (
          <div className="bg-card rounded-2xl p-4 border-2 border-primary/30 shadow-elevated space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="Day #" type="number" value={form.day_num || ''} onChange={e => setForm(f => ({ ...f, day_num: parseInt(e.target.value) }))} />
              <Input placeholder="Start Time" value={form.time || ''} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} />
              <Input placeholder="End Time" value={form.end_time || ''} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} />
            </div>
            <Input placeholder={t('العنوان بالعربية', 'Title (Arabic)')} value={form.title_ar || ''} onChange={e => setForm(f => ({ ...f, title_ar: e.target.value }))} />
            <Input placeholder={t('العنوان بالإنجليزية', 'Title (English)')} value={form.title_en || ''} onChange={e => setForm(f => ({ ...f, title_en: e.target.value }))} />
            <Input placeholder={t('الوصف بالعربية', 'Description (Arabic)')} value={form.desc_ar || ''} onChange={e => setForm(f => ({ ...f, desc_ar: e.target.value }))} />
            <Input placeholder={t('الوصف بالإنجليزية', 'Description (English)')} value={form.desc_en || ''} onChange={e => setForm(f => ({ ...f, desc_en: e.target.value }))} />
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder={t('الموقع', 'Location')} value={form.location || ''} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
              <Input placeholder={t('المنطقة', 'Zone')} value={form.zone || ''} onChange={e => setForm(f => ({ ...f, zone: e.target.value }))} />
              <Input placeholder={t('الفئة', 'Category')} value={form.category || ''} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder={t('السعة القصوى', 'Max Capacity')} type="number" value={form.max_capacity || ''} onChange={e => setForm(f => ({ ...f, max_capacity: e.target.value ? parseInt(e.target.value) : undefined }))} />
              <select value={form.agenda_class || 'optional'} onChange={e => setForm(f => ({ ...f, agenda_class: e.target.value as any }))}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="mandatory">{t('إلزامي', 'Mandatory')}</option>
                <option value="reserved">{t('محجوز', 'Reserved')}</option>
                <option value="optional">{t('اختياري', 'Optional')}</option>
                <option value="break">{t('استراحة', 'Break')}</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              {[
                { key: 'is_mandatory', label: t('إلزامي', 'Mandatory') },
                { key: 'is_organizer_reserved', label: t('محجوز للمنظّم', 'Organizer reserved') },
                { key: 'is_paid', label: t('مدفوع', 'Paid') },
                { key: 'dont_miss', label: t('لا تفوّت', "Don't Miss") },
                { key: 'credit_eligible', label: t('يشمله الرصيد', 'Credit Eligible') },
                { key: 'is_editable', label: t('قابل للتعديل', 'Editable') },
                { key: 'group_only', label: t('خاص بالمجموعة', 'Group only') },
              ].map(flag => (
                <label key={flag.key} className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={!!(form as any)[flag.key]} onChange={e => setForm(f => ({ ...f, [flag.key]: e.target.checked }))}
                    className="rounded border-input" />
                  {flag.label}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <Button onClick={() => saveMutation.mutate(form as any)} disabled={saveMutation.isPending} className="flex-1">
                <Save className="w-4 h-4 mr-1" /> {t('حفظ', 'Save')}
              </Button>
              <Button variant="outline" onClick={() => { setEditingId(null); setForm({}); }}>{t('إلغاء', 'Cancel')}</Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {items?.map(item => (
            <div key={item.id} className="bg-card rounded-xl p-3 border border-border shadow-card flex items-center gap-3">
              <div className="text-center min-w-[50px]">
                <p className="text-xs font-bold text-primary">{t(`يوم ${item.day_num}`, `Day ${item.day_num}`)}</p>
                <p className="text-[10px] text-muted-foreground">{item.time}{item.end_time ? `-${item.end_time}` : ''}</p>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{item.title_en}</p>
                <p className="text-xs text-muted-foreground truncate">{item.title_ar}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => startEdit(item)} className="p-1.5 rounded-lg bg-primary/10 text-primary"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => deleteMutation.mutate(item.id)} className="p-1.5 rounded-lg bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminSchedule;
