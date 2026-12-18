import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type ScheduleItem = Tables<'schedule_items'>;

export const useScheduleItems = (tab?: string, day?: number) => {
  return useQuery({
    queryKey: ['schedule_items', tab, day],
    queryFn: async () => {
      let query = supabase.from('schedule_items').select('*').eq('is_active', true);
      if (tab) query = query.eq('tab', tab as any);
      if (day) query = query.eq('day_num', day);
      query = query.order('day_num').order('sort_order').order('time');
      const { data, error } = await query;
      if (error) throw error;
      return data as ScheduleItem[];
    },
  });
};

export const useJourneyDays = () => {
  return useQuery({
    queryKey: ['journey_days'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedule_items')
        .select('*')
        .eq('is_active', true)
        .in('tab', ['program', 'venue'])
        .order('day_num')
        .order('time');
      if (error) throw error;

      // Group by day
      const days: Record<number, ScheduleItem[]> = {};
      (data || []).forEach(item => {
        if (!days[item.day_num]) days[item.day_num] = [];
        days[item.day_num].push(item);
      });
      return days;
    },
  });
};
