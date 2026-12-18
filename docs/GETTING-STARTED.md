# Getting started

This walkthrough takes you from an empty Supabase project to a running Navaar deployment. Every
secret stays in Supabase (dashboard or CLI) — nothing sensitive goes into the repository.

**Prerequisites**

- Node.js 22 and npm (the version the lockfile and CI use)
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) (use the platform installer, or a project dependency via `npx supabase`)
- A Supabase project (free tier is fine) — create one at [supabase.com/dashboard](https://supabase.com/dashboard)

> Docker is **not** required for the hosted path below. If you want a fully local stack,
> `supabase start` works with the included `supabase/config.toml` and applies the migrations.

---

## 1. Install and configure the frontend

Clone `https://github.com/wa1939/navaar-events.git` and run the following commands from `navaar-events/`.

```bash
npm ci
cp .env.example .env
```

Edit `.env` with the values from **Dashboard → Project Settings → API**:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | the `publishable` / `anon` key (public by design) |
| `VITE_SUPABASE_PROJECT_ID` | `<PROJECT_REF>` |

## 2. Apply the database

```bash
supabase login
supabase link --project-ref <PROJECT_REF>
supabase db push
```

This applies every file under `supabase/migrations/` in order: schema with row-level security,
the tournament bracket functions, the e-mail queue (`pgmq`), cron jobs, and the platform settings
(`event_settings`, `support_contacts`, the SSO-aware `handle_new_user` trigger).

Confirm the row count in the dashboard: **Database → Migrations** should list every file as applied.

**Required extensions** — check availability and permissions in your project before applying the migrations:

| Extension | Enabled by | Used for |
|---|---|---|
| `pgmq` | `20260423124255` | queues `auth_emails`, `transactional_emails` and `auth_emails_dlq` for the e-mail worker |
| `pg_net` | `20260423124255`, `20260429094413`, `20260429095650` | outbound HTTP from the database (`net.http_post`): e-mail worker, push-notification trigger, reminders |
| `pg_cron` | `20260423124255` (extension only), `20260429095650` | schedules the `navaar-schedule-reminders` job (`* * * * *`) via `cron.schedule` |
| `supabase_vault` | `20260423124255`, `20260429094413`, `20260429095650` | secret storage read through `vault.decrypted_secrets` (Resend key, `edge_caller_key`) |

Primary keys use the built-in `gen_random_uuid()` — no `uuid-ossp` needed. On a local `supabase start` the same extensions venue with the stack.

**What has been checked on these migrations, and what has not.** All 37 files were replayed in order against an in-memory PostgreSQL (PGlite) that provides stand-in `auth`, `storage`, `realtime`, `cron`, `net` and `vault` schemas and the `pgmq` extension. This tests migration order and statement execution in that harness. It does not execute every function body or verify live access rules. The replay **skips the `CREATE EXTENSION` statements for `pg_net`, `pg_cron` and `supabase_vault`** (they cannot load in memory), so it does **not** prove that those extensions are enabled on your project, that `net.http_post` reaches the Edge Functions, that cron jobs fire on schedule, or any behaviour of Supabase Auth, Storage or Realtime. Those need a real project: finish this guide and run section 10.

## 3. Deploy the Edge Functions

```bash
supabase functions deploy
```

`supabase/config.toml` already marks `auth-email-hook`, `get-vapid-public-key`, `send-push-notification`
and `schedule-reminders` as `verify_jwt = false` (they verify callers themselves: signature, service role, or nothing sensitive).
`process-email-queue` requires a `service_role` JWT at the gateway.

## 4. Set Edge Function secrets

Copy the template, fill it in, upload it, then **delete the filled file** (it is git-ignored, but still):

```bash
cp supabase/functions/.env.example supabase/functions/.env
$EDITOR supabase/functions/.env
supabase secrets set --env-file supabase/functions/.env
```

| Secret | Used by | Where to get it |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` | all functions | Dashboard → Project Settings → API (service role key — **secret**) |
| `APP_NAME` | e-mail | Your brand, e.g. `Navaar` |
| `EMAIL_PROVIDER` | e-mail | `resend` · `smtp` · `console` |
| `EMAIL_FROM` | e-mail | e.g. `Navaar <no-reply@yourdomain.com>` |
| `RESEND_API_KEY` | e-mail (resend) | [resend.com/api-keys](https://resend.com/api-keys) — verify your domain first |
| `SMTP_URL` | e-mail (smtp) | e.g. `smtp://user:pass@smtp.example.com:465` (SES, Mailgun, SendGrid, Gmail app password…) |
| `SEND_EMAIL_HOOK_SECRET` | `auth-email-hook` | created in step 5 |
| `EMAIL_PREVIEW_SECRET` (optional) | `auth-email-hook` | any random string; enables `GET /auth-email-hook?type=invite` to preview templates |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | push | `npx web-push generate-vapid-keys --json` |
| `VAPID_SUBJECT` | push | `mailto:admin@yourdomain.com` |

`console` is the default when `EMAIL_PROVIDER` is unset — it logs the e-mail instead of sending, which is right for local development.

## 5. Wire the auth e-mail hook

Dashboard → **Authentication → Auth Hooks → Send Email**:

1. Choose **HTTPS**, URL `https://<PROJECT_REF>.supabase.co/functions/v1/auth-email-hook`
2. **Generate secret** → copy the `v1,whsec_…` value → store it as `SEND_EMAIL_HOOK_SECRET` (step 4)

Until this is done, Supabase sends its default templates through its own mailer. After it is done,
every auth e-mail (invite, magic link, recovery, e-mail change, re-authentication code) is rendered
by `auth-email-hook` and delivered through your provider.

## 6. One-time database settings

On a **new** project, inspect [`supabase/setup.sql`](../supabase/setup.sql) before applying the required settings privately. Set the URL for your project and use the Supabase Vault UI to create the named secret. If it exists, update it through Vault rather than rerunning the template’s existing-secret branch. Do not commit edited SQL, put privileged keys in the frontend or run the optional examples blindly. The required settings are:

- `app.settings.supabase_url` — used by the DB trigger that calls `send-push-notification` and by the reminders cron
- a Vault secret `edge_caller_key` — the service-role key those calls present (the functions reject anything else)

It also contains optional snippets: restricting SSO to your e-mail domain, adding support contacts,
and bootstrapping the first admin.

## 7. Authentication URL configuration

Dashboard → **Authentication → URL Configuration**:

- **Site URL**: `http://localhost:8080` for development, your production URL later
- **Redirect URLs**: add `http://localhost:8080/**` and `https://<your-app>/**` — the OAuth callback `…/auth/callback` must be covered

## 8. Run

```bash
npm run dev      # http://localhost:8080
```

Open the app, then create the first admin: **Dashboard → Authentication → Users → Add user**,
then in the SQL Editor:

```sql
INSERT INTO public.user_roles (user_id, role) VALUES ('<USER_UUID>', 'admin') ON CONFLICT DO NOTHING;
```

Sign in with that user → `/admin` is now available.

## 9. Make it yours

1. **Event settings** — set names, dates, duration and timezone on `event_settings` row 1, and mirror the calendar in `src/config/app.ts` for signed-out and offline users. See [Branding](BRANDING.md).
   (drives reminders, the SSO allow-list and server-side copy)
2. **UI copy** — `src/config/app.ts` (brand, tagline, event name/dates shown on the splash and home), `src/config/benefits.ts`
3. **Brand** — `docs/BRANDING.md`
4. **Content** — add sessions in the host desk. Configure seats, food and documents only if the venue needs them. The fixture dataset is separate.

## 10. Verify

```bash
npm run typecheck && npm run lint && npm test
npm run build                                                             # production build — do NOT set VITE_AUTH_PROVIDERS here
npm run preview -- --port 4173 --strictPort --host 127.0.0.1 &        # serves dist/
VITE_AUTH_PROVIDERS="google,microsoft,custom:acme:Acme SSO" \
  npm run dev -- --port 5174 --strictPort --host 127.0.0.1 &          # SSO lives only on this dev server
node scripts/verify-browser.mjs http://127.0.0.1:4173 --full           # browser checks; --full = a missing SSO server is a failure
# screenshots are written to artifacts/browser/ (git-ignored) — docs/assets/ holds the curated ones
```

Then, with real credentials: send yourself an invite (admin → Guests → Invite) and confirm the
branded e-mail arrives; enable notifications on your phone (install the PWA) and send a test push
(Plan → bell → Allow notifications → Send test notification, after subscribing; see [Notifications](NOTIFICATIONS.md)); if you use SSO, finish [docs/AUTHENTICATION.md](AUTHENTICATION.md).

## 11. Deploy the frontend

Any static host that rewrites unknown paths to `index.html`:

- **Vercel** — import the repo; `vercel.json` already sets the rewrite. Add the `VITE_*` env vars.
- **Netlify / Cloudflare Pages** — build command `npm run build`, output `dist`; `public/_redirects` handles deep links.
- **nginx** — `try_files $uri /index.html;` for the SPA, serve `dist/`.

Set the production URL as the Supabase **Site URL** and add `https://<your-app>/auth/callback` to Redirect URLs.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| E-mails arrive from Supabase's default mailer | Send Email hook not wired (step 5) or hook returned non-200 — check `supabase functions logs auth-email-hook` |
| `RESEND_API_KEY not configured` / `SMTP_URL not configured` | secrets missing for the chosen `EMAIL_PROVIDER` |
| No push notifications | VAPID secrets missing, or the DB trigger warns `send-push trigger not configured` (step 6), or the device never subscribed (iOS needs the PWA installed from Safari) |
| SSO button does nothing / `provider not enabled` | provider not enabled in Dashboard → Authentication → Providers, or redirect URL not allow-listed |
| `Forbidden` from `schedule-reminders` / `send-push-notification` | machine call without a service-role JWT — run `supabase/setup.sql` |
| Reminders never fire | `event_settings.start_date`/`days`/`timezone` don't match today in the event timezone |

## 12. Regenerate the screenshots

The [visual tour](TOUR.md) and [capture list](screenshots.json) identify each preview, viewport and action. Signed-in screens use [fictional data](../src/fixtures/README.md); ordinary sign-in uses the built app and SSO screenshots use a separately configured sign-in page. The script below covers a subset and **overwrites matching PNG files**. Run it in a disposable checkout; review images and refresh capture hashes before committing changes:

```bash
npm run fixtures &                                   # fixture renderer on http://127.0.0.1:4721 (dev-only mode)
VITE_AUTH_PROVIDERS="google,microsoft,custom:acme:Acme SSO" npm run dev -- --port 4722 --strictPort --host 127.0.0.1 &   # real login page with SSO buttons
node scripts/capture-features.mjs                    # writes docs/assets/features/*.png (ONLY=name1,name2 to subset)
```

Inspect the results before committing them — they are documentation, and a screenshot of an empty state is worse than none.
