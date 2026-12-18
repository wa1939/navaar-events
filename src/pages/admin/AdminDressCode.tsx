import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Shirt, Save } from 'lucide-react';

import { EVENT } from '@/config/app';
const DAYS = Array.from({length: EVENT.days}, (_,i)=>({num:i+1, ar:`اليوم ${i+1}`, en:`Day ${i+1}`}));

const CATEGORIES = [
  { key: 'program', ar: 'جلسات البرنامج', en: 'Program Sessions' },
  { key: 'restaurants', ar: 'المطاعم', en: 'Restaurants' },
  { key: 'field_visit', ar: 'زيارة خارجية', en: 'Field visit' },
  { key: 'venue_activities', ar: 'أنشطة المكان', en: 'Venue sessions' },
  { key: 'tournaments', ar: 'البطولات', en: 'Tournaments' },
];

const AdminDressCode: React.FC = () => {
  const { t } = useLanguage();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['dress_code_admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dress_code')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [enabled, setEnabled] = React.useState(true);
  const [textAr, setTextAr] = React.useState('');
  const [textEn, setTextEn] = React.useState('');
  const [days, setDays] = React.useState<number[]>([]);
  const [cats, setCats] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (data) {
      setEnabled(data.is_enabled);
      setTextAr(data.text_ar || '');
      setTextEn(data.text_en || '');
      setDays(data.applies_to_days || []);
      setCats(data.applies_to_categories || []);
    }
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        is_enabled: enabled,
        text_ar: textAr,
        text_en: textEn,
        applies_to_days: days,
        applies_to_categories: cats,
      };
      if (data?.id) {
        const { error } = await supabase.from('dress_code').update(payload).eq('id', data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('dress_code').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'));
      qc.invalidateQueries({ queryKey: ['dress_code_admin'] });
      qc.invalidateQueries({ queryKey: ['dress_code'] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggleDay = (n: number) =>
    setDays((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n].sort()));
  const toggleCat = (k: string) =>
    setCats((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  return (
    <AdminLayout>
      <div className="p-6 max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shirt className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{t('تعليمات الزي', 'Dress Code')}</h1>
            <p className="text-sm text-muted-foreground">
              {t('إدارة النص والأيام والأنشطة المرتبطة', 'Manage text, days, and applicable activities')}
            </p>
          </div>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">{t('جارٍ التحميل...', 'Loading...')}</p>
        ) : (
          <div className="bg-card rounded-2xl border border-border p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-bold">{t('عرض على الصفحة الرئيسية', 'Show on Home')}</Label>
                <p className="text-xs text-muted-foreground">
                  {t('تفعيل أو إخفاء البطاقة', 'Toggle the card visibility')}
                </p>
              </div>
              <Switch checked={enabled} onCheckedChange={setEnabled} />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-bold">{t('النص (عربي)', 'Text (Arabic)')}</Label>
              <Textarea value={textAr} onChange={(e) => setTextAr(e.target.value)} rows={4} dir="rtl" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-bold">{t('النص (إنجليزي)', 'Text (English)')}</Label>
              <Textarea value={textEn} onChange={(e) => setTextEn(e.target.value)} rows={4} dir="ltr" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-bold">{t('الأيام المعنية', 'Applicable Days')}</Label>
              <div className="grid grid-cols-2 gap-2">
                {DAYS.map((d) => (
                  <label key={d.num} className="flex items-center gap-2 p-2.5 rounded-lg border border-border cursor-pointer hover:bg-accent/30">
                    <Checkbox checked={days.includes(d.num)} onCheckedChange={() => toggleDay(d.num)} />
                    <span className="text-sm">{t(d.ar, d.en)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-bold">{t('الأنشطة المعنية', 'Applicable Activities')}</Label>
              <div className="grid grid-cols-1 gap-2">
                {CATEGORIES.map((c) => (
                  <label key={c.key} className="flex items-center gap-2 p-2.5 rounded-lg border border-border cursor-pointer hover:bg-accent/30">
                    <Checkbox checked={cats.includes(c.key)} onCheckedChange={() => toggleCat(c.key)} />
                    <span className="text-sm">{t(c.ar, c.en)}</span>
                  </label>
                ))}
              </div>
            </div>

            <Button onClick={() => save.mutate()} disabled={save.isPending} className="w-full">
              <Save className="w-4 h-4 me-2" />
              {save.isPending ? t('جارٍ الحفظ...', 'Saving...') : t('حفظ التغييرات', 'Save Changes')}
            </Button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDressCode;
