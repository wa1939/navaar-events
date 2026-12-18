import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Database } from '@/integrations/supabase/types';
import { ChevronDown, ChevronUp, User } from 'lucide-react';

type ActivityStatus = Database['public']['Enums']['activity_status'];

const statusMeta: Record<ActivityStatus, { emoji: string; ar: string; en: string; color: string }> = {
  going: { emoji: '🚀', ar: 'ذاهب', en: 'Going', color: 'bg-primary/10 text-primary' },
  planning: { emoji: '📋', ar: 'يخطط', en: 'Planning', color: 'bg-ochre-soft/15 text-rust' },
  interested: { emoji: '👀', ar: 'مهتم', en: 'Interested', color: 'bg-blush/20 text-wine' },
  resting: { emoji: '😴', ar: 'يستريح', en: 'Resting', color: 'bg-muted text-muted-foreground' },
};

const ORDER: ActivityStatus[] = ['going', 'planning', 'interested', 'resting'];

interface Props {
  scheduleItemId: string;
}

const ActivityParticipants: React.FC<Props> = ({ scheduleItemId }) => {
  const { t } = useLanguage();
  const [openStatus, setOpenStatus] = useState<ActivityStatus | null>(null);

  const { data: rows } = useQuery({
    queryKey: ['activity_participants', scheduleItemId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guest_activity_status')
        .select('user_id, status')
        .eq('schedule_item_id', scheduleItemId);
      if (error) throw error;
      const userIds = [...new Set((data || []).map((d) => d.user_id))];
      const profiles: Record<string, { full_name_ar: string | null; full_name_en: string | null; avatar_url: string | null }> = {};
      if (userIds.length > 0) {
        const { data: profs } = await (supabase as any)
          .from('profiles_public')
          .select('id, full_name_ar, full_name_en, avatar_url')
          .in('id', userIds);
        (profs || []).forEach((p) => { profiles[p.id] = p; });
      }
      return (data || []).map((d) => ({ ...d, profiles: profiles[d.user_id] || null })) as Array<{
        user_id: string;
        status: ActivityStatus;
        profiles: { full_name_ar: string | null; full_name_en: string | null; avatar_url: string | null } | null;
      }>;
    },
  });

  const counts: Record<ActivityStatus, number> = { going: 0, planning: 0, interested: 0, resting: 0 };
  const byStatus: Record<ActivityStatus, typeof rows> = { going: [], planning: [], interested: [], resting: [] } as any;
  (rows || []).forEach((r) => {
    counts[r.status] = (counts[r.status] || 0) + 1;
    (byStatus[r.status] as any).push(r);
  });

  const total = (rows || []).length;
  if (total === 0) return null;

  return (
    <div className="mt-2.5 pt-2.5 border-t border-current/10">
      <div className="flex flex-wrap gap-1.5">
        {ORDER.map((s) => {
          if (!counts[s]) return null;
          const meta = statusMeta[s];
          const isOpen = openStatus === s;
          return (
            <button
              key={s}
              onClick={(e) => { e.stopPropagation(); setOpenStatus(isOpen ? null : s); }}
              className={`flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold transition-all ${meta.color} ${isOpen ? 'ring-2 ring-current/30' : ''}`}
            >
              <span>{meta.emoji}</span>
              <span>{counts[s]}</span>
              <span className="opacity-80">{t(meta.ar, meta.en)}</span>
              {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {openStatus && (byStatus[openStatus] as any[])?.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 bg-foreground/5 rounded-xl p-2 space-y-1 max-h-48 overflow-y-auto">
              <p className="text-[10px] font-bold opacity-60 px-1 mb-1">
                {statusMeta[openStatus].emoji} {t(statusMeta[openStatus].ar, statusMeta[openStatus].en)} ({(byStatus[openStatus] as any[]).length})
              </p>
              {(byStatus[openStatus] as any[]).map((r) => {
                const ar = r.profiles?.full_name_ar || r.profiles?.full_name_en || '';
                const en = r.profiles?.full_name_en || r.profiles?.full_name_ar || '';
                const name = t(ar, en) || t('ضيف', 'Guest');
                return (
                  <div key={r.user_id} className="flex items-center gap-2 px-1 py-1">
                    {r.profiles?.avatar_url ? (
                      <img src={r.profiles.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-foreground/10 flex items-center justify-center">
                        <User className="w-3 h-3 opacity-60" />
                      </div>
                    )}
                    <span className="text-[11px] font-semibold truncate">{name}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ActivityParticipants;
