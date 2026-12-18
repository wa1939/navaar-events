/**
 * Which event day is "today"?
 * -------------------------------
 * Pure calendar arithmetic in the event's IANA time zone — no elapsed-hours math, so a guest who
 * opens the app at 23:59 local is still on the same day, and 00:30 local is already the next one
 * even when UTC still says yesterday. Inputs come from `event_settings` (database) with the
 * `EVENT` constants in `src/config/app.ts` as the fallback; the hook lives in `hooks/useEventDay.ts`.
 *
 *   getEventDay(new Date('2028-05-13T21:30:00Z'), { startDate: '2028-05-14', days: 4, timeZone: 'Africa/Nairobi' })
 *   // → { phase: 'during', dayNum: 1 }  (00:30 in Nairobi is already Day 1)
 */

export interface EventWindow {
  /** ISO calendar date of Day 1, e.g. '2028-05-14' */
  startDate: string;
  /** Number of event days (≥ 1) */
  days: number;
  /** IANA zone the event is expressed in, e.g. 'Africa/Nairobi' */
  timeZone: string;
}

export type EventPhase = 'before' | 'during' | 'after' | 'unknown';

export interface EventDayInfo {
  phase: EventPhase;
  /** 1-based event day for `now`; null when before / after / unknown */
  dayNum: number | null;
  /** Day whose plan makes sense to show: today, Day 1 before the event, the last day after it */
  dayToShow: number;
  totalDays: number | null;
  /** Only for `before`: calendar days until Day 1 (1 = tomorrow) */
  daysUntilStart: number | null;
  /** Calendar date of `dayToShow` (YYYY-MM-DD) */
  dateISO: string | null;
  /** Calendar date of `now` in the event zone (YYYY-MM-DD) */
  nowISO: string;
  /** Zone actually used (UTC when the configured one is invalid) */
  timeZone: string;
  /** true when the configured zone was missing/invalid and UTC was used instead */
  fallbackTimeZone: boolean;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

interface ParsedDate {
  y: number;
  mo: number;
  d: number;
  /** UTC midnight of the calendar date — a plain ordinal for date math */
  utc: number;
}

const parseISODate = (value: string): ParsedDate | null => {
  const m = ISO_DATE.exec(value.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const utc = Date.UTC(y, mo - 1, d);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null; // 2026-02-31 etc.
  return { y, mo, d, utc };
};

const ordinalOf = (utc: number) => Math.floor(utc / DAY_MS);

const isoFromOrdinal = (ordinal: number) => new Date(ordinal * DAY_MS).toISOString().slice(0, 10);

/** Calendar date (YYYY-MM-DD) of `date` in `timeZone`; falls back to UTC for an invalid zone. */
export function zonedISODate(date: Date, timeZone: string): { iso: string; fallback: boolean } {
  try {
    const iso = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
    if (ISO_DATE.test(iso)) return { iso, fallback: false };
  } catch {
    // RangeError: unknown IANA zone → UTC below
  }
  return { iso: date.toISOString().slice(0, 10), fallback: true };
}

/**
 * "14 May 2028" / "14 مايو 2028" for a YYYY-MM-DD *calendar* date, in Western digits.
 * The date has already been chosen in the event zone (see getEventDay); it is formatted here as the plain
 * Gregorian date it names — formatting an instant "in the zone" a second time would roll 2028-05-14 over to
 * 15 May for UTC+12/+14 zones such as Pacific/Auckland or Pacific/Kiritimati.
 */
export function formatEventDate(dateISO: string | null, lang: 'ar' | 'en'): string {
  const parsed = dateISO ? parseISODate(dateISO) : null;
  if (!parsed) return '';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC', // formatting UTC midnight of that calendar date — no zone shift by construction
  }).format(parsed.utc);
}

export function getEventDay(now: Date, cfg?: Partial<EventWindow> | null): EventDayInfo {
  const requestedZone = typeof cfg?.timeZone === 'string' && cfg.timeZone.trim() ? cfg.timeZone.trim() : null;
  const timeZone = requestedZone ?? 'UTC';
  const zoned = zonedISODate(now, timeZone);
  const fallbackTimeZone = !requestedZone || zoned.fallback;

  const start = typeof cfg?.startDate === 'string' ? parseISODate(cfg.startDate) : null;
  const days = typeof cfg?.days === 'number' && Number.isInteger(cfg.days) && cfg.days >= 1 ? cfg.days : null;

  const base = {
    nowISO: zoned.iso,
    timeZone: fallbackTimeZone ? 'UTC' : timeZone,
    fallbackTimeZone,
    totalDays: days,
    dayNum: null as number | null,
    daysUntilStart: null as number | null,
  };

  if (!start || !days) {
    return { ...base, phase: 'unknown', dayToShow: 1, dateISO: start ? isoFromOrdinal(ordinalOf(start.utc)) : null };
  }

  const today = parseISODate(zoned.iso);
  const startOrdinal = ordinalOf(start.utc);
  if (!today) {
    return { ...base, phase: 'unknown', dayToShow: 1, dateISO: isoFromOrdinal(startOrdinal) };
  }

  const dayNum = ordinalOf(today.utc) - startOrdinal + 1;
  if (dayNum < 1) {
    return { ...base, phase: 'before', dayToShow: 1, daysUntilStart: 1 - dayNum, dateISO: isoFromOrdinal(startOrdinal) };
  }
  if (dayNum > days) {
    return { ...base, phase: 'after', dayToShow: days, dateISO: isoFromOrdinal(startOrdinal + days - 1) };
  }
  return { ...base, phase: 'during', dayNum, dayToShow: dayNum, dateISO: isoFromOrdinal(startOrdinal + dayNum - 1) };
}
