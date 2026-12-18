import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import BottomNav from '@/components/BottomNav';
import { ChevronLeft, Bell, AlertTriangle, Info, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import EnablePushCard from '@/components/EnablePushCard';

const typeIcon: Record<string, React.FC<{ className?: string }>> = {
  info: Info,
  reminder: Clock,
  alert: AlertTriangle,
  update: Bell,
};

const linkify = (text: string) => {
  const parts = text.split(/(https?:\/\/[^\s<>"')]+)/g);
  return parts.map((p, i) =>
    /^https?:\/\//.test(p) ? (
      <a
        key={i}
        href={p}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="text-primary underline break-all"
      >
        {p}
      </a>
    ) : (
      <React.Fragment key={i}>{p}</React.Fragment>
    )
  );
};

const NotificationsPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ['notifications_list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: readIds } = useQuery({
    queryKey: ['my_reads', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_reads')
        .select('notification_id')
        .eq('user_id', user!.id);
      if (error) throw error;
      return new Set(data?.map(r => r.notification_id));
    },
  });

  const markRead = useMutation({
    mutationFn: async (notifId: string) => {
      if (readIds?.has(notifId)) return;
      const { error } = await supabase.from('notification_reads').insert({ user_id: user!.id, notification_id: notifId });
      if (error) throw error;
    },
    onSuccess: () => Promise.all(['my_reads', 'my_notification_reads'].map(key => qc.invalidateQueries({ queryKey: [key] }))),
  });

  return (
    <div className="min-h-screen bg-background pb-24" dir={dir}>
      <div className="px-4 safe-top pb-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/home')} className="p-2 rounded-full bg-foreground/5">
            <ChevronLeft className={`w-5 h-5 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          </button>
          <h1 className="text-xl font-bold">{t('الإشعارات', 'Notifications')}</h1>
        </div>
      </div>

      <div className="px-4 space-y-3">
        <EnablePushCard />
        {(!notifications || notifications.length === 0) && (
          <p className="text-sm text-muted-foreground text-center py-8">{t('لا توجد إشعارات', 'No notifications yet')}</p>
        )}
        {notifications?.map((n, idx) => {
          const Icon = typeIcon[n.type] || Bell;
          const isRead = readIds?.has(n.id) ?? false;
          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => !isRead && user && markRead.mutate(n.id)}
              className={`bg-card rounded-2xl p-4 shadow-card border flex items-start gap-3 cursor-pointer ${
                isRead ? 'border-border' : 'border-primary/25'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                n.type === 'alert' ? 'bg-destructive/10' : 'bg-primary/10'
              }`}>
                <Icon className={`w-5 h-5 ${n.type === 'alert' ? 'text-destructive' : 'text-primary'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm">{t(n.title_ar, n.title_en)}</h3>
                  {!isRead && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">{linkify(t(n.body_ar || '', n.body_en || ''))}</p>
                <p className="text-[10px] text-muted-foreground/60 mt-2">
                  {new Date(n.created_at).toLocaleDateString(dir === 'rtl' ? 'ar-SA' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <BottomNav />
    </div>
  );
};

export default NotificationsPage;
