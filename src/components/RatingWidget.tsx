import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

export type RatingTargetType = Database['public']['Enums']['rating_target_type'];

interface RatingWidgetProps {
  targetType: RatingTargetType;
  targetId?: string | null;
  titleAr?: string;
  titleEn?: string;
  compact?: boolean;
}

const RatingWidget: React.FC<RatingWidgetProps> = ({ targetType, targetId = null, titleAr, titleEn, compact }) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [stars, setStars] = useState(0);
  const [hoverStars, setHoverStars] = useState(0);
  const [comment, setComment] = useState('');
  const [expanded, setExpanded] = useState(false);

  const queryKey = ['rating', user?.id, targetType, targetId];

  const { data: existing } = useQuery({
    queryKey,
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from('ratings').select('*').eq('user_id', user!.id).eq('target_type', targetType);
      q = targetId ? q.eq('target_id', targetId) : q.is('target_id', null);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (existing) {
      setStars(existing.stars);
      setComment(existing.comment || '');
    }
  }, [existing?.id]);

  const save = useMutation({
    mutationFn: async (val: { stars: number; comment: string }) => {
      if (!user) throw new Error('Not signed in');
      const payload = {
        user_id: user.id,
        target_type: targetType,
        target_id: targetId,
        stars: val.stars,
        comment: val.comment.trim() || null,
      };
      if (existing) {
        const { error } = await supabase.from('ratings').update(payload).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('ratings').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      toast.success(t('شكراً لتقييمك!', 'Thanks for your rating!'));
      setExpanded(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (!user) return null;

  const handleStarClick = (n: number) => {
    setStars(n);
    setExpanded(true);
  };

  const display = hoverStars || stars;

  return (
    <div className={`${compact ? 'mt-2' : 'mt-3 pt-3 border-t border-current/10'}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold opacity-70">
            {existing ? t('تقييمك', 'Your rating') : t('قيّم هذه التجربة', 'Rate this')}
          </span>
          {existing && <Check className="w-3 h-3 text-primary" />}
        </div>
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleStarClick(n)}
              onMouseEnter={() => setHoverStars(n)}
              onMouseLeave={() => setHoverStars(0)}
              className="p-0.5 active:scale-90 transition"
              aria-label={`${n} stars`}
            >
              <Star
                className={`w-4 h-4 transition-colors ${n <= display ? 'fill-ochre text-ochre' : 'text-current opacity-30'}`}
              />
            </button>
          ))}
        </div>
      </div>

      {expanded && stars > 0 && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2 space-y-2">
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t('تعليق اختياري...', 'Optional comment...')}
            className="text-xs min-h-[60px]"
            maxLength={500}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => save.mutate({ stars, comment })}
              disabled={save.isPending}
              className="flex-1 bg-primary text-primary-foreground rounded-lg py-1.5 text-xs font-bold active:scale-[0.98] transition disabled:opacity-50"
            >
              {save.isPending ? t('جارٍ الحفظ...', 'Saving...') : t('إرسال التقييم', 'Submit rating')}
            </button>
            <button
              type="button"
              onClick={() => { setExpanded(false); if (existing) { setStars(existing.stars); setComment(existing.comment || ''); } else { setStars(0); setComment(''); } }}
              className="px-3 bg-foreground/5 rounded-lg py-1.5 text-xs font-semibold"
            >
              {t('إلغاء', 'Cancel')}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default RatingWidget;
