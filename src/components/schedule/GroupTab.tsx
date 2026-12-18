import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Clock3, Sparkles, Dumbbell, Clock, Heart, LucideIcon } from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  clock: Clock3,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  heart: Heart,
};

const GroupTab: React.FC = () => {
  const { t } = useLanguage();

  const { data: hours, isLoading } = useQuery({
    queryKey: ['group_hours'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_hours' as any)
        .select('*')
        .eq('is_active', true)
        .order('sort_order');
      if (error) throw error;
      return data as any[];
    },
  });

  return (
    <div className="px-4 py-4 space-y-5">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-4 bg-gradient-to-br from-blush/20 to-wine/10 border border-wine/30"
      >
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-wine/20 flex items-center justify-center">
            <Heart className="w-4 h-4 text-wine" />
          </div>
          <h2 className="text-sm font-bold text-wine">{t('للمجموعات', 'For groups')}</h2>
        </div>
        <p className="text-xs text-foreground/70 leading-relaxed">
          {t(
            'مواعيد يحددها المنظم لمجموعات بعينها.',
            'Times set aside by the host for specific groups.'
          )}
        </p>
      </motion.div>

      {/* Daily group hours */}
      <div>
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-2.5">
          {t('الأوقات اليومية المخصصة للمجموعات', 'Daily group-only hours')}
        </h3>
        {isLoading ? (
          <p className="text-xs text-muted-foreground text-center py-6 animate-pulse">{t('جارٍ التحميل...', 'Loading...')}</p>
        ) : !hours || hours.length === 0 ? (
          <div className="bg-muted/40 rounded-2xl p-5 text-center">
            <p className="text-xs text-muted-foreground">
              {t('لا توجد أوقات مخصصة حالياً.', 'No group-only hours configured yet.')}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {hours.map((h, i) => {
              const Icon = iconMap[h.icon] || Sparkles;
              return (
                <motion.div
                  key={h.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-card rounded-2xl p-3.5 border border-border shadow-card flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-blush/20 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-wine" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold leading-tight">{t(h.name_ar, h.name_en)}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {t('ساعات مخصصة للمجموعات يومياً', 'Group-only hours daily')}
                    </p>
                  </div>
                  <div className="text-end flex-shrink-0">
                    <div className="flex items-center gap-1 text-wine font-bold text-xs">
                      <Clock className="w-3 h-3" />
                      <span>{t(h.time_ar, h.time_en)}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default GroupTab;
