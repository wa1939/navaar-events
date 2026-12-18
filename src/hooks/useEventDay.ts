import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { EVENT } from '@/config/app';
import { getEventDay, type EventDayInfo, type EventWindow } from '@/lib/event-day';

/**
 * The event day for "now", from the configured event window.
 * Source of truth is the `event_settings` row (start_date, days, timezone — the same values the
 * reminders cron uses); the `EVENT` constants are the fallback when the row is missing or the query
 * fails. Out-of-range / missing data never throws: see `getEventDay`.
 */
export const useEventDay = (now: Date = new Date()): EventDayInfo => {
  const { data } = useQuery({
    queryKey: ['event_window'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase
        .from('event_settings')
        .select('start_date, days, timezone')
        .limit(1)
        .maybeSingle();
      return data ?? null;
    },
  });

  const window: Partial<EventWindow> = {
    startDate: data?.start_date || EVENT.startDate,
    days: data?.days ?? EVENT.days,
    timeZone: data?.timezone || EVENT.timezone,
  };
  return getEventDay(now, window);
};
