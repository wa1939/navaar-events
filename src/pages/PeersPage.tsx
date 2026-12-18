import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import BottomNav from '@/components/BottomNav';
import { Users, Search, MapPin, Calendar } from 'lucide-react';
import { Input } from '@/components/ui/input';

const PeersPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const { user } = useAuth();
  const [search, setSearch] = useState('');

  // All guest profiles
  const { data: peers } = useQuery({
    queryKey: ['peers'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('profiles_public')
        .select('id, full_name_en, full_name_ar, avatar_url')
        .order('full_name_en');
      if (error) throw error;
      return data.filter(p => p.id !== user?.id);
    },
    enabled: !!user,
  });

  // All activity statuses (going)
  const { data: allStatuses } = useQuery({
    queryKey: ['all_peer_statuses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guest_activity_status')
        .select('user_id, status, schedule_items(title_en, title_ar, time, day_num)')
        .eq('status', 'going');
      if (error) throw error;
      return data;
    },
  });

  const filtered = peers?.filter(p =>
    !search ||
    p.full_name_en?.toLowerCase().includes(search.toLowerCase()) ||
    p.full_name_ar?.includes(search)
  );

  const getGoingActivities = (userId: string) =>
    allStatuses?.filter(s => s.user_id === userId) || [];

  const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
  const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

  return (
    <div className="min-h-screen bg-background pb-24" dir={dir}>
      <div className="px-4 safe-top pb-2">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-wine flex items-center justify-center">
            <Users className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{t('المشاركون', 'Participants')}</h1>
            <p className="text-xs text-muted-foreground">{peers?.length || 0} {t('مشارك', 'participants')}</p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input placeholder={t('بحث...', 'Search...')} value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="px-4 space-y-2 mt-2">
        {filtered?.map(peer => {
          const going = getGoingActivities(peer.id);
          return (
            <motion.div key={peer.id} variants={item}
              className="bg-card rounded-xl p-3 border border-border shadow-card">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-primary">
                    {(peer.full_name_en || '?')[0].toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{t(peer.full_name_ar || peer.full_name_en || '', peer.full_name_en || peer.full_name_ar || '')}</p>
                  {going.length > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-primary flex-shrink-0" />
                      <p className="text-[10px] text-muted-foreground truncate">
                        {t('ذاهب إلى', 'Going to')}: {going.map((g: any) => g.schedule_items?.title_en).join(', ')}
                      </p>
                    </div>
                  )}
                </div>
                {going.length > 0 && (
                  <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                    {going.length} {t('نشاط', 'events')}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <BottomNav />
    </div>
  );
};

export default PeersPage;
