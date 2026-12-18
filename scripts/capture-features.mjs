// Capture product screenshots for the README / docs from the REAL app.
//
//   npx vite --mode fixtures --port 4721 &                                   # fixture renderer (synthetic data)
//   VITE_AUTH_PROVIDERS=google,microsoft,custom:acme:Acme SSO npx vite --port 4722 &   # SSO login (real LoginPage)
//   node scripts/capture-features.mjs
//
// Guest/admin screens come from the fixture renderer (real routes + components, in-memory synthetic
// dataset — see src/fixtures/). The SSO screen comes from the ordinary dev server with providers in env,
// so it is the actual login UI; no IdP is contacted. Output: docs/assets/features/*.png (curated docs).
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, process.env.SHOT_DIR ?? 'docs/assets/features');
const FIX = process.env.FIXTURE_BASE ?? 'http://127.0.0.1:4721';
const SSO = process.env.SSO_BASE ?? 'http://127.0.0.1:4722';
mkdirSync(OUT, { recursive: true });

const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ar-SA' };
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'en-US' };

/** name, device, url, ready (text that must be visible on the real screen), optional settle action */
const shots = [
  // Guest — mobile, both languages
  { name: 'today-ar', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/today&role=guest&lang=ar`, ready: ['اليوم 1'] },
  { name: 'today-en', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/today&role=guest&lang=en`, ready: ['Day 1'] },
  { name: 'journey-en', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/journey&role=guest&lang=en`, ready: ['Day 1'] },
  { name: 'schedule-program-ar', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/schedule&role=guest&lang=ar`, ready: ['البرنامج'] },
  { name: 'room-reveal-en', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/room&role=guest&lang=en`, ready: ['My space'] },
  { name: 'tickets-ar', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/tickets&role=guest&lang=ar`, ready: ['التذاكر والتصاريح'] },
  { name: 'notifications-en', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/notifications&role=guest&lang=en`, ready: ['Notifications'] },
  { name: 'restaurants-ar', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/restaurants&role=guest&lang=ar`, ready: ['الطعام والقهوة'] },
  // Host workspace — desktop
  { name: 'admin-dashboard-en', ctx: DESKTOP, url: `${FIX}/fixtures.html?at=/admin&role=admin&lang=en`, ready: ['Host desk'] },
  { name: 'admin-schedule-ar', ctx: DESKTOP, url: `${FIX}/fixtures.html?at=/admin/schedule&role=admin&lang=ar`, ready: ['إدارة الجدول'] },
  { name: 'admin-live-lists-en', ctx: DESKTOP, url: `${FIX}/fixtures.html?at=/admin/live-lists&role=admin&lang=en`, settle: 'select-first-activity', ready: ['Live Lists'] },
  { name: 'admin-notifications-en', ctx: DESKTOP, url: `${FIX}/fixtures.html?at=/admin/notifications&role=admin&lang=en`, ready: ['Notifications & Announcements'] },
  { name: 'admin-rooms-ar', ctx: DESKTOP, url: `${FIX}/fixtures.html?at=/admin/rooms&role=admin&lang=ar`, full: true, ready: ['إدارة المساحات'] },
  // Role behaviour: a guest opening /admin is bounced to /home (AdminRoute) — the day board must be showing
  { name: 'admin-guard-guest', ctx: MOBILE, url: `${FIX}/fixtures.html?at=/admin&role=guest&lang=en`, settle: 'expect-redirect-home', ready: ['My agenda for this day'] },
  // SSO — the real login page with providers configured (dev server), desktop + mobile
  { name: 'sso-login-desktop-en', ctx: DESKTOP, url: `${SSO}/login`, settle: 'lang-en', ready: ['Continue with'] },
  { name: 'sso-login-mobile-ar', ctx: MOBILE, url: `${SSO}/login`, ready: ['المتابعة عبر'] },
];

// System Chromium when present (Arch: /usr/sbin/chromium), else Playwright's bundled build.
const executablePath = process.env.CHROMIUM_PATH || (existsSync('/usr/sbin/chromium') ? '/usr/sbin/chromium' : undefined);
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
const report = [];
const ONLY = (process.env.ONLY ?? '').split(',').filter(Boolean);
const selected = ONLY.length ? shots.filter((s) => ONLY.includes(s.name)) : shots;

for (const shot of selected) {
  const context = await browser.newContext({ ...shot.ctx });
  // Keep the harness offline-safe: no third-party requests (weather etc.) leave the machine.
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(FIX) || url.startsWith(SSO) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  try {
    await page.goto(shot.url, { waitUntil: 'networkidle', timeout: 45000 });
    if (shot.settle === 'lang-en') {
      await page.evaluate(() => localStorage.setItem('navaar-lang', 'en'));
      await page.reload({ waitUntil: 'networkidle' });
    }
    // Readiness = the screen's real content is visible (per-shot `ready` strings), not a character count.
    const readyOk = await page
      .waitForFunction((words) => words.every((w) => document.body.innerText.includes(w)), shot.ready ?? [], { timeout: 20000 })
      .then(() => true, () => false);
    await page.waitForTimeout(1600); // framer-motion settle
    if (shot.settle === 'select-first-activity') {
      // Live Lists uses a native <select>: pick the second option for real. A failure here fails the shot — never swallowed.
      const select = page.locator('select').first();
      await select.waitFor({ state: 'visible', timeout: 10000 });
      const options = await select.locator('option').count();
      if (options < 2) throw new Error(`live-list picker exposes ${options} option(s); expected a second activity to select`);
      await select.selectOption({ index: 1 });
      await page.waitForTimeout(1500);
    }
    if (shot.settle === 'expect-redirect-home') await page.waitForTimeout(3200);
    const file = path.join(OUT, `${shot.name}.png`);
    await page.screenshot({ path: file, fullPage: !!shot.full });
    const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
    const pathname = new URL(page.url()).pathname;
    const ok = readyOk && errors.length === 0;
    report.push({ name: shot.name, ok, readyOk, pathname, chars: text.length, errors, preview: text.slice(0, 90) });
    console.log(`${ok ? 'OK  ' : 'WARN'} ${shot.name} → ${pathname} (${text.length} chars${readyOk ? '' : ', expected content missing'}${errors.length ? ', pageerrors: ' + errors.length : ''})`);
  } catch (e) {
    report.push({ name: shot.name, ok: false, error: String(e).slice(0, 200) });
    console.log(`FAIL ${shot.name}: ${String(e).slice(0, 120)}`);
  }
  await context.close();
}

await browser.close();
const bad = report.filter((r) => !r.ok);
console.log(`\n${report.length - bad.length}/${report.length} captured → ${path.relative(ROOT, OUT)}/`);
process.exit(bad.length ? 1 : 0);
