import { describe, expect, it, vi } from 'vitest';
import { getEventDay, formatEventDate, zonedISODate } from '@/lib/event-day';

/**
 * Event day arithmetic must follow the event's calendar in its IANA zone — never elapsed hours.
 * Fixture: a 4-day window starting 2028-05-14 in Africa/Nairobi (UTC+3, no DST).
 */
const WINDOW = { startDate: '2028-05-14', days: 4, timeZone: 'Africa/Nairobi' };
const at = (iso: string) => new Date(iso);

describe('getEventDay — local calendar days, not elapsed hours', () => {
  it('00:30 Nairobi is already Day 1 even though UTC still says 13 May', () => {
    const info = getEventDay(at('2028-05-13T21:30:00Z'), WINDOW); // 00:30 +03 on 14 May
    expect(info).toMatchObject({ phase: 'during', dayNum: 1, dayToShow: 1, dateISO: '2028-05-14', nowISO: '2028-05-14' });
    expect(info.fallbackTimeZone).toBe(false);
    expect(info.timeZone).toBe('Africa/Nairobi');
  });

  it('23:30 UTC on 13 May (02:30 Nairobi, 14 May) is Day 1; 20:59 UTC (23:59 Nairobi, 13 May) is still "before"', () => {
    expect(getEventDay(at('2028-05-13T20:59:00Z'), WINDOW)).toMatchObject({ phase: 'before', dayNum: null, dayToShow: 1, daysUntilStart: 1 });
    expect(getEventDay(at('2028-05-13T21:00:00Z'), WINDOW)).toMatchObject({ phase: 'during', dayNum: 1 });
  });

  it('a guest opening the app at 23:59 local is still on the same day — no elapsed-hours drift', () => {
    expect(getEventDay(at('2028-05-14T20:59:59Z'), WINDOW)).toMatchObject({ phase: 'during', dayNum: 1 }); // 23:59:59 Nairobi
    expect(getEventDay(at('2028-05-14T21:00:00Z'), WINDOW)).toMatchObject({ phase: 'during', dayNum: 2, dateISO: '2028-05-15' }); // 00:00 Nairobi
  });

  it('before → during → after, with the plan clamped to Day 1 / last day', () => {
    expect(getEventDay(at('2028-05-10T12:00:00Z'), WINDOW)).toMatchObject({ phase: 'before', daysUntilStart: 4, dayToShow: 1, dateISO: '2028-05-14' });
    expect(getEventDay(at('2028-05-16T10:00:00+03:00'), WINDOW)).toMatchObject({ phase: 'during', dayNum: 3, dateISO: '2028-05-16' });
    expect(getEventDay(at('2028-05-17T20:59:00Z'), WINDOW)).toMatchObject({ phase: 'during', dayNum: 4, dateISO: '2028-05-17' }); // 23:59 on the last day
    expect(getEventDay(at('2028-05-17T21:00:00Z'), WINDOW)).toMatchObject({ phase: 'after', dayNum: null, dayToShow: 4, dateISO: '2028-05-17' }); // 00:00 after
  });

  it('handles missing or invalid window data without throwing (falls back to showing Day 1)', () => {
    expect(getEventDay(at('2028-05-15T10:00:00Z'), null)).toMatchObject({ phase: 'unknown', dayNum: null, dayToShow: 1, dateISO: null, fallbackTimeZone: true });
    expect(getEventDay(at('2028-05-15T10:00:00Z'), { ...WINDOW, startDate: 'not-a-date' })).toMatchObject({ phase: 'unknown', dayToShow: 1, dateISO: null });
    expect(getEventDay(at('2028-05-15T10:00:00Z'), { ...WINDOW, startDate: '2026-02-31' })).toMatchObject({ phase: 'unknown' }); // impossible date
    expect(getEventDay(at('2028-05-15T10:00:00Z'), { ...WINDOW, days: 0 })).toMatchObject({ phase: 'unknown' });
    expect(getEventDay(at('2028-05-15T10:00:00Z'), { ...WINDOW, days: 2.5 })).toMatchObject({ phase: 'unknown' });
    expect(getEventDay(at('2028-05-15T10:00:00Z'), { ...WINDOW, startDate: '2028-05-14T00:00:00Z' })).toMatchObject({ phase: 'unknown' }); // must be a calendar date
  });

  it('an unknown IANA zone falls back to UTC (flagged) instead of throwing', () => {
    const info = getEventDay(at('2028-05-14T10:00:00Z'), { ...WINDOW, timeZone: 'Mars/Olympus' });
    expect(info).toMatchObject({ phase: 'during', dayNum: 1, timeZone: 'UTC', fallbackTimeZone: true });
    expect(zonedISODate(at('2028-05-14T23:30:00Z'), 'Mars/Olympus')).toEqual({ iso: '2028-05-14', fallback: true });
  });

  it('works across a DST transition (Europe/Lisbon springs forward on 2026-03-29)', () => {
    const cfg = { startDate: '2026-03-28', days: 3, timeZone: 'Europe/Lisbon' };
    // 00:30Z is 00:30 Lisbon (UTC+0) on 29 Mar → Day 2; 01:30Z is 02:30 Lisbon (UTC+1) on 29 Mar → still Day 2
    expect(getEventDay(at('2026-03-29T00:30:00Z'), cfg)).toMatchObject({ phase: 'during', dayNum: 2, nowISO: '2026-03-29' });
    expect(getEventDay(at('2026-03-29T01:30:00Z'), cfg)).toMatchObject({ phase: 'during', dayNum: 2, nowISO: '2026-03-29' });
    // Midnight Lisbon (23:00Z on 29 Mar) → Day 3
    expect(getEventDay(at('2026-03-29T23:00:00Z'), cfg)).toMatchObject({ phase: 'during', dayNum: 3, nowISO: '2026-03-30' });
  });
});

describe('formatEventDate — the chosen Gregorian date, never re-shifted by the zone', () => {
  const plain = (s: string) => s.replace(/[\u200E\u200F]/g, ''); // Intl may wrap Arabic numerals in directional marks
  // Regression: 2028-05-14 used to display "15 May 2028" for UTC+12/+14 zones because the label was
  // formatted from noon UTC "in the zone". The day is *chosen* in the event zone; the label is the plain date.
  const zones: Array<[string, string]> = [
    ['Africa/Nairobi', '2028-05-13T21:30:00Z'], // 00:30 on 14 May (UTC+3)
    ['Pacific/Auckland', '2028-05-13T21:30:00Z'], // 09:30 on 14 May (UTC+12)
    ['Pacific/Kiritimati', '2028-05-13T21:30:00Z'], // 11:30 on 14 May (UTC+14)
  ];
  it.each(zones)('English: Day 1 of 2028-05-14 reads "14 May 2028" in %s (Day 2 reads "15 May 2028")', (timeZone, now) => {
    const cfg = { startDate: '2028-05-14', days: 3, timeZone };
    const day1 = getEventDay(new Date(now), cfg);
    expect(day1).toMatchObject({ phase: 'during', dayNum: 1, dateISO: '2028-05-14' });
    expect(formatEventDate(day1.dateISO, 'en')).toBe('14 May 2028');
    const day2 = getEventDay(new Date('2028-05-14T21:30:00Z'), cfg); // 14 May + 24h in every zone above
    expect(day2).toMatchObject({ phase: 'during', dayNum: 2, dateISO: '2028-05-15' });
    expect(formatEventDate(day2.dateISO, 'en')).toBe('15 May 2028');
  });
  it.each(zones)('Arabic: Day 1 of 2028-05-14 reads "14 مايو 2028" with Western digits in %s', (timeZone, now) => {
    const cfg = { startDate: '2028-05-14', days: 3, timeZone };
    const day1 = getEventDay(new Date(now), cfg);
    expect(plain(formatEventDate(day1.dateISO, 'ar'))).toBe('14 مايو 2028');
    const last = getEventDay(new Date('2028-05-15T21:30:00Z'), cfg);
    expect(last).toMatchObject({ phase: 'during', dayNum: 3, dateISO: '2028-05-16' });
    expect(plain(formatEventDate(last.dateISO, 'ar'))).toBe('16 مايو 2028');
  });
  it('formats a bare date identically regardless of where the viewer is, and returns "" for missing/invalid input', () => {
    expect(formatEventDate('2028-05-14', 'en')).toBe('14 May 2028');
    expect(plain(formatEventDate('2028-05-14', 'ar'))).toBe('14 مايو 2028');
    expect(formatEventDate(null, 'en')).toBe('');
    expect(formatEventDate('2026-02-31', 'en')).toBe('');
    expect(formatEventDate('14/05/2026', 'ar')).toBe('');
  });
});

describe('useEventDay — event_settings wins, config is the fallback', () => {
  it('falls back to the EVENT constants when the row is missing, and uses the row when present', async () => {
    const row = vi.hoisted(() => ({ value: null as null | { start_date: string; days: number; timezone: string } }));
    vi.doMock('@/integrations/supabase/client', () => ({
      supabase: {
        from: () => ({
          select: () => ({
            limit: () => ({ maybeSingle: async () => ({ data: row.value, error: null }) }),
          }),
        }),
      },
    }));
    vi.resetModules();
    const { renderHook, waitFor } = await import('@testing-library/react');
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query');
    const React = await import('react');
    const { useEventDay } = await import('@/hooks/useEventDay');
    const now = new Date('2028-06-02T10:00:00Z'); // after the sample event, inside a June window

    const wrapper = ({ children }: { children: React.ReactNode }) => React.createElement(QueryClientProvider, { client: new QueryClient() }, children);

    // No row → EVENT constants (sample event, 3 days from 2027-09-10) → "now" is after it
    const fallback = renderHook(() => useEventDay(now), { wrapper });
    await waitFor(() => expect(fallback.result.current.phase).toBe('after'));
    expect(fallback.result.current).toMatchObject({ dayToShow: 3, totalDays: 3, dateISO: '2027-09-12' });
    fallback.unmount();

    // Row present → it wins over the constants
    row.value = { start_date: '2028-06-01', days: 5, timezone: 'Africa/Nairobi' };
    const live = renderHook(() => useEventDay(now), { wrapper });
    await waitFor(() => expect(live.result.current.phase).toBe('during'));
    expect(live.result.current).toMatchObject({ dayNum: 2, dayToShow: 2, totalDays: 5, dateISO: '2028-06-02', timeZone: 'Africa/Nairobi' });
    live.unmount();
    vi.doUnmock('@/integrations/supabase/client');
  });
});
