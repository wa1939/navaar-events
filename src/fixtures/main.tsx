/**
 * Navaar — fixture renderer entry (DEV / TEST ONLY).
 *
 * Mounts the REAL app (src/App.tsx → production routes, guards, menus, pages) with the synthetic
 * in-memory client (./supabase.ts). Query params choose the view:
 *   ?at=/today     route to open (replaces the URL before React mounts)
 *   ?role=guest|admin   synthetic role (admin exercises AdminRoute)
 *   ?lang=ar|en    interface language (navaar-lang storage key, as the app does)
 *
 * Not reachable in production: only fixtures.html loads this file, and fixtures.html is not a
 * build input (see vite.config.ts). No session forging — the "session" is a local plain object.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';

// Self-hosted fonts (SIL Open Font License) — same imports as src/main.tsx.
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';

import App from '../App';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'ar';
localStorage.setItem('navaar-lang', lang);

// Deterministic clock: Day numbers, date labels and countdowns depend on "now", so the harness pins it
// to a moment inside the sample event (Day 1, 10:40 UTC). Override with ?now=<ISO instant>.
const FIXED_NOW = params.get('now') ?? '2027-09-10T10:40:00Z';
const fixedNowMs = Date.parse(FIXED_NOW);
if (!Number.isNaN(fixedNowMs)) {
  const RealDate = Date;
  class FixtureDate extends RealDate {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]) {
      if (args.length === 0) super(fixedNowMs);
      else super(...(args as [any]));
    }
    static override now() { return fixedNowMs; }
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).Date = FixtureDate;
}

const at = params.get('at');
if (at && at.startsWith('/')) {
  // The harness runs from /fixtures.html; move to the requested route before the router mounts.
  window.history.replaceState(null, '', at);
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
