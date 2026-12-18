import React, { useState, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Star, MessageSquare } from 'lucide-react';

const TYPE_LABELS: Record<string, { ar: string; en: string }> = {
  schedule_item: { ar: 'فعالية / نشاط', en: 'Schedule Item' },
  restaurant: { ar: 'مطعم', en: 'Restaurant' },
  tournament: { ar: 'بطولة', en: 'Tournament' },
  flight_outbound: { ar: 'الذهاب', en: 'Outbound' },
  flight_return: { ar: 'العودة', en: 'Return' },
  transfer_to_venue: { ar: 'الوصول إلى الموقع', en: 'Venue transfer' },
  transfer_to_airport: { ar: 'التنقل إلى المطار', en: 'Transfer to Airport' },
  overall: { ar: 'تقييم الفعالية', en: 'Overall event' },
};

const AdminRatings: React.FC = () => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<string>('all');

  const { data: ratings } = useQuery({
    queryKey: ['admin_ratings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('ratings').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: scheduleItems } = useQuery({
    queryKey: ['admin_schedule_titles'],
    queryFn: async () => {
      const { data } = await supabase.from('schedule_items').select('id, title_ar, title_en');
      return data || [];
    },
  });

  const { data: restaurants } = useQuery({
    queryKey: ['admin_restaurant_titles'],
    queryFn: async () => {
      const { data } = await supabase.from('restaurants').select('id, name_ar, name_en');
      return data || [];
    },
  });

  const titleFor = (type: string, id: string | null): string => {
    if (!id) return TYPE_LABELS[type]?.[t('ar', 'en') as 'ar' | 'en'] || type;
    if (type === 'schedule_item') {
      const it = scheduleItems?.find((x) => x.id === id);
      return it ? t(it.title_ar, it.title_en) : id.slice(0, 8);
    }
    if (type === 'restaurant') {
      const r = restaurants?.find((x) => x.id === id);
      return r ? t(r.name_ar, r.name_en) : id.slice(0, 8);
    }
    return id.slice(0, 8);
  };

  const grouped = useMemo(() => {
    const map = new Map<string, { type: string; targetId: string | null; ratings: typeof ratings }>();
    (ratings || []).forEach((r) => {
      const key = `${r.target_type}::${r.target_id || 'null'}`;
      if (!map.has(key)) map.set(key, { type: r.target_type, targetId: r.target_id, ratings: [] });
      map.get(key)!.ratings!.push(r);
    });
    return Array.from(map.values()).filter((g) => filter === 'all' || g.type === filter);
  }, [ratings, filter]);

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div>
          <h1 className="text-xl font-bold">{t('التقييمات', 'Ratings')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{t('متوسط النجوم وتعليقات الضيوف لكل تجربة', 'Average stars and guest comments per experience')}</p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setFilter('all')} className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${filter === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
            {t('الكل', 'All')}
          </button>
          {Object.keys(TYPE_LABELS).map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${filter === k ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              {t(TYPE_LABELS[k].ar, TYPE_LABELS[k].en)}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {grouped.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">{t('لا توجد تقييمات بعد', 'No ratings yet')}</p>
          )}
          {grouped.map((g) => {
            const avg = g.ratings!.reduce((s, x) => s + x.stars, 0) / g.ratings!.length;
            const comments = g.ratings!.filter((x) => x.comment);
            return (
              <div key={`${g.type}-${g.targetId}`} className="bg-card border border-border rounded-2xl p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-muted-foreground uppercase font-bold">
                      {t(TYPE_LABELS[g.type]?.ar || g.type, TYPE_LABELS[g.type]?.en || g.type)}
                    </p>
                    <h3 className="text-sm font-bold truncate">{titleFor(g.type, g.targetId)}</h3>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Star className="w-4 h-4 fill-ochre text-ochre" />
                    <span className="font-black text-sm">{avg.toFixed(1)}</span>
                    <span className="text-xs text-muted-foreground">({g.ratings!.length})</span>
                  </div>
                </div>
                {comments.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-border space-y-2">
                    {comments.slice(0, 5).map((c) => (
                      <div key={c.id} className="text-xs flex items-start gap-2">
                        <MessageSquare className="w-3 h-3 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="flex items-center gap-1.5">
                            {Array.from({ length: c.stars }).map((_, i) => (
                              <Star key={i} className="w-2.5 h-2.5 fill-ochre text-ochre" />
                            ))}
                          </div>
                          <p className="text-foreground/80 mt-0.5">{c.comment}</p>
                        </div>
                      </div>
                    ))}
                    {comments.length > 5 && (
                      <p className="text-[11px] text-muted-foreground">+ {comments.length - 5} {t('تعليقات أخرى', 'more comments')}</p>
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

export default AdminRatings;
