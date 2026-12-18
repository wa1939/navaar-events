/**
 * Navaar — brand & event configuration
 * ------------------------------------------------------------------
 * Everything an organiser changes to make Navaar theirs lives here (or in the
 * database). See docs/BRANDING.md.
 *
 *  - Brand:        APP_NAME, APP_TAGLINE, the mark in src/components/BrandMark.tsx
 *  - Theme:        CSS variables in src/index.css (paper / ink / vermilion / wine)
 *  - Event copy:   EVENT (name, dates, timezone) — nothing about a place or a route
 *  - Feature copy: src/config/benefits.ts
 *  - Auth / SSO:   read from Vite env (VITE_AUTH_PROVIDERS, …) — see src/lib/sso.ts
 */

export type Locale = 'ar' | 'en';
export interface Localized {
  ar: string;
  en: string;
}

export const APP_NAME = 'Navaar';
export const APP_TAGLINE: Localized = {
  ar: 'اختر الجلسات، رتّب يومك، واعرف أين تتجه.',
  en: 'Find sessions, plan your day and see where to go.',
};

/** Prefix for every browser-storage key the app writes (localStorage, locks). */
export const STORAGE_PREFIX = 'navaar';

/**
 * Default calendar for a new installation. Use the same dates as event_settings.
 * Dates are plain calendar dates in `timezone`; the day number is always computed from
 * `event_settings` (start_date, days, timezone) with these values as the fallback.
 * Weather is optional and configured per venue in `event_settings`
 * (weather_label, weather_lat, weather_lon) — nothing location-specific lives in code.
 */
export const EVENT = {
  name: { ar: 'جدول الفعالية', en: 'Event planner' } as Localized,
  kind: {
    ar: 'برنامج الفعالية',
    en: 'Programme',
  } as Localized,
  year: '2027',
  dateRange: { ar: '10 – 12 سبتمبر', en: '10 – 12 September' } as Localized,
  /** Number of programme days — must match event_settings.days. */
  days: 3,
  /** ISO date of Day 1 — must match event_settings.start_date. */
  startDate: '2027-09-10',
  /** IANA timezone the schedule is expressed in (also set in event_settings). */
  timezone: 'UTC',
  /** When the "rate the event" prompt appears on the day board. */
  ratingOpensAt: '2027-09-12T16:00:00Z',
  /** The three blocks of the programme, in display order (keys are the schedule tab values). */
  blocks: [
    { key: 'program', ar: 'البرنامج', en: 'Programme' },
    { key: 'venue', ar: 'كل الجلسات', en: 'All sessions' },
    { key: 'tournaments', ar: 'المسابقات', en: 'Competitions' },
  ],
};

/** Who runs the event. Shown in the copyright line and welcome copy. */
export const ORGANIZER = {
  name: { ar: 'فريق التنظيم', en: 'Event team' } as Localized,
  supportEmail: 'desk@example.test',
};

/** Default language and the languages the UI ships with. */
export const DEFAULT_LOCALE: Locale = 'ar';
export const SUPPORTED_LOCALES: Locale[] = ['ar', 'en'];

export const COPYRIGHT = `© ${new Date().getFullYear()} ${APP_NAME}`;
