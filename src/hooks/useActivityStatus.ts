import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Database } from '@/integrations/supabase/types';

type ActivityStatus = Database['public']['Enums']['activity_status'];

export const useMyActivityStatuses = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my_activity_statuses', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guest_activity_status')
        .select('*')
        .eq('user_id', user!.id);
      if (error) throw error;
      const map: Record<string, ActivityStatus> = {};
      data?.forEach(s => { map[s.schedule_item_id] = s.status; });
      return map;
    },
  });
};

export const useSetActivityStatus = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ scheduleItemId, status }: { scheduleItemId: string; status: ActivityStatus }) => {
      const { error } = await supabase
        .from('guest_activity_status')
        .upsert({
          user_id: user!.id,
          schedule_item_id: scheduleItemId,
          status,
        }, { onConflict: 'user_id,schedule_item_id' });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['my_activity_statuses'] });
      qc.invalidateQueries({ queryKey: ['home_glance_going'] });
      qc.invalidateQueries({ queryKey: ['activity_participants', vars.scheduleItemId] });
      qc.invalidateQueries({ queryKey: ['my_going_activities_today'] });
    },
  });
};
