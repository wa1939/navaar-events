/** Compute in absolute time first, then compare calendar dates in the venue zone. */
export function reminderWindow(settings: { start_date: string; timezone: string; days: number }, now: number) {
  const at = new Date(now + 15 * 60_000);
  const fields = new Intl.DateTimeFormat('en-GB', {
    timeZone: settings.timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at);
  const part = (key: string) => fields.find((f) => f.type === key)!.value;
  const ymd = `${part('year')}-${part('month')}-${part('day')}`;
  const dayNum = 1 + Math.round((Date.parse(ymd) - Date.parse(settings.start_date)) / 86_400_000);
  if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > settings.days) return null;
  return { dayNum, targetTime: `${part('hour')}:${part('minute')}` };
}
