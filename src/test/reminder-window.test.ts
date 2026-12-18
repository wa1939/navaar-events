import { describe, expect, it } from 'vitest';
import { reminderWindow } from '../../supabase/functions/schedule-reminders/window';

describe('reminder calendar', () => {
  const cfg = { start_date: '2030-02-01', days: 2, timezone: 'Asia/Tokyo' };
  it('rolls into the next local day before selecting sessions', () => {
    expect(reminderWindow(cfg, Date.parse('2030-02-01T14:50:00Z'))).toEqual({ dayNum: 2, targetTime: '00:05' });
  });
  it('does not send after the event or before the first day', () => {
    expect(reminderWindow(cfg, Date.parse('2030-02-02T14:50:00Z'))).toBeNull();
    expect(reminderWindow(cfg, Date.parse('2030-01-31T14:30:00Z'))).toBeNull();
  });
  it('handles a one-day programme across a daylight saving gap', () => {
    expect(reminderWindow({ start_date: '2025-03-30', days: 1, timezone: 'Europe/London' }, Date.parse('2025-03-30T00:55:00Z'))).toEqual({ dayNum: 1, targetTime: '02:10' });
  });
});
