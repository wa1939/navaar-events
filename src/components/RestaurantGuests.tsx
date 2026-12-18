import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { ChevronDown, ChevronUp, User, Users } from 'lucide-react';

interface Props {
  userIds: string[];
}

const RestaurantGuests: React.FC<Props> = ({ userIds }) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const { data: profiles } = useQuery({
    queryKey: ['restaurant_guest_profiles', [...userIds].sort().join(',')],
    enabled: open && userIds.length > 0,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('profiles_public')
        .select('id, full_name_ar, full_name_en, avatar_url')
        .in('id', userIds);
      if (error) throw error;
      return data as Array<{ id: string; full_name_ar: string | null; full_name_en: string | null; avatar_url: string | null }>;
    },
  });

  if (userIds.length === 0) return null;

  return (
    <>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}
        className={`flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold transition-all bg-primary/10 text-primary ${open ? 'ring-2 ring-primary/30' : ''}`}
      >
        <Users className="w-3 h-3" />
        <span>{userIds.length}</span>
        <span className="opacity-80">{t('حجز', 'booked')}</span>
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden w-full"
          >
            <div className="mt-2 bg-foreground/5 rounded-xl p-2 space-y-1 max-h-48 overflow-y-auto">
              {(profiles || []).map((p) => {
                const ar = p.full_name_ar || p.full_name_en || '';
                const en = p.full_name_en || p.full_name_ar || '';
                const name = t(ar, en) || t('ضيف', 'Guest');
                return (
                  <div key={p.id} className="flex items-center gap-2 px-1 py-1">
                    {p.avatar_url ? (
                      <img src={p.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-foreground/10 flex items-center justify-center">
                        <User className="w-3 h-3 opacity-60" />
                      </div>
                    )}
                    <span className="text-[11px] font-semibold truncate">{name}</span>
                  </div>
                );
              })}
              {profiles && profiles.length === 0 && (
                <p className="text-[10px] text-center text-muted-foreground py-2">{t('جاري التحميل...', 'Loading...')}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default RestaurantGuests;
