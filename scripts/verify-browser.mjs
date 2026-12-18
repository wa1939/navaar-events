// Browser verification for the Navaar PWA build.
//
//   node scripts/verify-browser.mjs [baseUrl] [--full]
//
// baseUrl      preview server for dist/ (default http://127.0.0.1:4173)
// --full       the SSO dev server (SSO_BASE, default http://127.0.0.1:5174, started with
//              VITE_AUTH_PROVIDERS=...) MUST be reachable — otherwise the run fails instead of skipping.
// SHOT_DIR     where screenshots go (default artifacts/browser/ — generated output, never tracked).
//
// Start the servers first (see docs/GETTING-STARTED.md §10). The production build must NOT have
// VITE_AUTH_PROVIDERS set — the suite asserts the provider-less login; SSO is enabled only on the dev server:
//   npm run preview -- --port 4173 --strictPort --host 127.0.0.1 &
//   VITE_AUTH_PROVIDERS="google,microsoft,custom:acme:Acme SSO" npm run dev -- --port 5174 --strictPort --host 127.0.0.1 &
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const FULL = args.includes('--full');
const BASE = args.find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:4173';
const SSO_BASE = process.env.SSO_BASE ?? 'http://127.0.0.1:5174';
const OUT = path.resolve(ROOT, process.env.SHOT_DIR ?? 'artifacts/browser');
mkdirSync(OUT, { recursive: true });

const results = [];
const skipped = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };
const reachable = async (url) => { try { const r = await fetch(url, { signal: AbortSignal.timeout(5000) }); return r.ok; } catch { return false; } };

// Readiness: a half-started preview server produces confusing failures, so fail fast with instructions.
if (!(await reachable(BASE + '/login'))) {
  console.error(`preview server not ready at ${BASE} — start it first:\n  npm run preview -- --port 4173 --strictPort --host 127.0.0.1 &`);
  process.exit(2);
}

// Use the system Chromium when present (Arch: /usr/sbin/chromium), else Playwright's bundled build.
const executablePath = process.env.CHROMIUM_PATH || (existsSync('/usr/sbin/chromium') ? '/usr/sbin/chromium' : undefined);
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });

// ---------- A. Production build, mobile viewport ----------
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ar-SA' });
await context.grantPermissions(['notifications'], { origin: BASE });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
const splashText = await page.evaluate(() => document.body.innerText);
check('splash renders brand + event name (AR)', /Navaar/.test(splashText) && /جدول الفعالية/.test(splashText), splashText.replace(/\s+/g, ' ').slice(0, 120));
check('default direction is RTL', (await page.evaluate(() => document.documentElement.dir)) === 'rtl');
await page.screenshot({ path: path.join(OUT, 'splash-ar.png') });

await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const loginText = await page.evaluate(() => document.body.innerText);
check('login renders e-mail form (AR)', /تسجيل الدخول/.test(loginText) && /كلمة المرور/.test(loginText));
check('no SSO buttons when providers unset', !/المتابعة عبر/.test(loginText));
await page.screenshot({ path: path.join(OUT, 'login-ar.png') });

// English + LTR
await page.evaluate(() => localStorage.setItem('navaar-lang', 'en'));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(800);
check('language switch → LTR', (await page.evaluate(() => document.documentElement.dir)) === 'ltr');
check('login renders in English', /Sign in/i.test(await page.evaluate(() => document.body.innerText)));
await page.screenshot({ path: path.join(OUT, 'login-en.png') });
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(OUT, 'splash-en.png') });

// Manifest + service worker
const manifestHref = await page.evaluate(() => document.querySelector('link[rel="manifest"]')?.getAttribute('href'));
const manifestOk = await page.evaluate(async (href) => { const r = await fetch(href); return r.ok && (await r.json()).short_name === 'Navaar'; }, manifestHref);
check('web manifest linked and valid', !!manifestHref && manifestOk, manifestHref);

const reg = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { scope: r.scope, script: r.active?.scriptURL, state: r.active?.state }; });
check('service worker registered at root scope', /\/$/.test(reg.scope) && /\/sw\.js$/.test(reg.script ?? '') && reg.state === 'activated', JSON.stringify(reg));
await page.waitForTimeout(1500);
const cached = await page.evaluate(async () => (await caches.keys()).length);
check('precache populated', cached > 0, `${cached} cache keys`);

// Make sure the page is a *controlled* client (WindowClient.navigate requires it) — as for any returning visitor.
await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(800);
check('page is controlled by the service worker', !!(await page.evaluate(() => navigator.serviceWorker.controller)));

// Push → notification (dispatch a PushEvent inside the worker thread)
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker', { timeout: 10000 }).catch(() => null));
check('service worker thread is reachable', !!worker);
let pushResult = [];
if (worker) {
  await worker.evaluate(async () => {
    const notes = await self.registration.getNotifications(); for (const n of notes) n.close();
    // Instrument so the handler is verified even where headless Chromium cannot display notifications.
    self.__shown = [];
    const orig = self.registration.showNotification.bind(self.registration);
    self.registration.showNotification = async (title, options) => { self.__shown.push({ title, options }); return orig(title, options); };
  });
  await worker.evaluate(() => {
    self.dispatchEvent(new PushEvent('push', { data: JSON.stringify({ title: 'Boarding soon', body: 'Bus departs at 18:15', dir: 'rtl', url: '/notifications' }) }));
  });
  await page.waitForTimeout(500);
  pushResult = await worker.evaluate(() => self.__shown.map(({ title, options }) => ({ title, body: options.body, dir: options.dir, data: options.data, badge: options.badge, icon: options.icon })));
}
check('push event → showNotification called with payload (title/body/dir/url/badge)', pushResult.length === 1 && pushResult[0].title === 'Boarding soon' && pushResult[0].dir === 'rtl' && pushResult[0].badge === '/icons/badge-96.png', JSON.stringify(pushResult));

// Notification click → app navigates to the payload URL
if (worker && pushResult.length) {
  await page.bringToFront();
  await worker.evaluate(async () => {
    const [n] = await self.registration.getNotifications();
    const notification = n ?? { close() {}, data: { url: '/notifications' } }; // real Notification when the browser displays one
    self.dispatchEvent(new NotificationEvent('notificationclick', { notification }));
  });
  // Observe the transition: /notifications is protected, so the signed-out test page is bounced to "/"
  // after the app's 2.5 s grace window — the SW navigation itself happens immediately.
  const seen = [];
  for (let i = 0; i < 20; i++) { seen.push(page.url()); await page.waitForTimeout(100); }
  check('notification click navigates the app to the notification URL', seen.some((u) => /\/notifications/.test(u)), [...new Set(seen)].join(' → '));
  await page.screenshot({ path: path.join(OUT, 'notifications-redirect.png') });
}

// ---------- Offline: real navigations, not just a cached splash ----------
await context.setOffline(true);
await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' }).catch(() => undefined);
await page.waitForTimeout(1500);
const offlineText = await page.evaluate(() => document.body.innerText).catch(() => '');
check('offline hard navigation to /login serves the cached shell', /Sign in|تسجيل الدخول/i.test(offlineText), offlineText.replace(/\s+/g, ' ').slice(0, 80));

// In-app (client-side) navigation while offline: the lazy route chunk must come from the precache.
await page.locator('a[href="/signup"]').first().click().catch(() => undefined);
await page.waitForTimeout(1500);
const inApp = { path: new URL(page.url()).pathname, text: await page.evaluate(() => document.body.innerText).catch(() => '') };
check('offline in-app navigation /login → /signup renders the route', inApp.path === '/signup' && /Create your account/.test(inApp.text), `${inApp.path} · ${inApp.text.replace(/\s+/g, ' ').slice(0, 60)}`);

// Hard navigation to a route never visited online while offline (deep link from a push / bookmark).
await page.goto(BASE + '/forgot-password', { waitUntil: 'domcontentloaded' }).catch(() => undefined);
await page.waitForTimeout(1500);
const deep = { path: new URL(page.url()).pathname, text: await page.evaluate(() => document.body.innerText).catch(() => '') };
check('offline deep link to an unvisited route (/forgot-password) renders', deep.path === '/forgot-password' && /Reset your password/.test(deep.text), `${deep.path} · ${deep.text.replace(/\s+/g, ' ').slice(0, 60)}`);
await page.screenshot({ path: path.join(OUT, 'offline-forgot-password.png') });
await context.setOffline(false);

check('no uncaught page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await context.close();

// ---------- B. SSO buttons (dev server on :5174 started with VITE_AUTH_PROVIDERS) ----------
const ssoReady = await reachable(SSO_BASE + '/login');
if (!ssoReady) {
  const msg = `SSO dev server not reachable at ${SSO_BASE} — start it with VITE_AUTH_PROVIDERS=... (docs/GETTING-STARTED.md §10)`;
  if (FULL) check('SSO dev server reachable (--full)', false, msg);
  else { skipped.push(msg); console.log('SKIP  SSO dev-server check — ' + msg); }
} else {
  const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const p2 = await c2.newPage();
  await p2.goto(SSO_BASE + '/login', { waitUntil: 'networkidle', timeout: 15000 });
  await p2.waitForTimeout(2500);
  const txt = await p2.evaluate(() => document.body.innerText);
  check('SSO buttons render from env (Google / Microsoft / Acme SSO)', /Google/.test(txt) && /Microsoft/.test(txt) && /Acme SSO/.test(txt));
  await p2.screenshot({ path: path.join(OUT, 'login-sso.png') });
  await c2.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed${skipped.length ? ` (${skipped.length} skipped — use --full to require them)` : ''}`);
console.log(`screenshots: ${path.relative(ROOT, OUT)}/`);
process.exit(failed.length ? 1 : 0);
