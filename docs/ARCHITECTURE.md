# Architecture

Navaar is a **static PWA + Supabase** application: there is no custom API server. The browser talks to
Supabase directly (Postgres through PostgREST with RLS, Auth, Storage), and the only server-side code
is a set of Deno Edge Functions for everything that must not run in a browser (sending mail, push,
admin actions, cron sweeps).

```
┌──────────────────────────── Browser ────────────────────────────┐
│ React 18 (Vite, TypeScript, Tailwind + shadcn/ui)               │
│   routes (lazy) → guest pages / admin console                   │
│   contexts: AuthProvider (supabase-js session) · LanguageProvider│
│   TanStack Query for data · React Router                        │
│ Service worker (Workbox, injectManifest)                        │
│   precache shell · network-first pages · push · click routing   │
└───────────────┬───────────────────────────────┬─────────────────┘
                │ HTTPS (PKCE auth, RLS)         │ Web Push (VAPID)
┌───────────────▼───────────────┐   ┌───────────▼──────────────────┐
│ Supabase                      │   │ Edge Functions (Deno)        │
│  Auth  (email, OAuth SSO)     │   │  auth-email-hook             │
│  Postgres + RLS               │◄──┤  process-email-queue         │
│   pgmq · pg_cron · pg_net     │──►│  send-push-notification      │
│  Storage (event photos, tickets)│  │  schedule-reminders          │
│  Vault (edge_caller_key)      │   │  invite-guest · admin-create-│
└───────────────────────────────┘   │  user · request-signup ·     │
                                    │  request-password-reset ·    │
                                    │  save-push-subscription ·    │
                                    │  get-vapid-public-key        │
                                    └──────┬───────────┬───────────┘
                                           ▼           ▼
                                    Resend / SMTP   Web Push service
```

## Frontend

| Area | Where | Notes |
|---|---|---|
| Entry | `src/main.tsx` | Web Locks polyfill for supabase-js on Safari; auth-link redirect **before** React mounts; SW registration (`virtual:pwa-register`) |
| Routes | `src/App.tsx` | `ProtectedRoute` (session, 2.5 s grace for refresh races) and `AdminRoute` (`has_role admin`); every page is `React.lazy` → its own chunk |
| Auth | `src/contexts/AuthContext.tsx`, `src/lib/auth-flow.ts`, `src/lib/sso.ts` | Session + profile + admin flag; token/code handling; SSO provider parsing |
| Language | `src/contexts/LanguageContext.tsx` | `ar` (default) / `en`, `dir` on every page root, `t(ar, en)` helper, Western digits forced |
| Data | TanStack Query + `supabase` typed client (`src/integrations/supabase/`) | `types.ts` generated from the schema |
| Event day | `src/lib/event-day.ts`, `src/hooks/useEventDay.ts` | which programme day is "today" — calendar arithmetic in the event's IANA zone from `event_settings` (config fallback); never elapsed hours |
| Schedule | `src/components/schedule/*` | day picker, filters, reservations and competitions; agenda classes colour-coded via `--agenda-*` tokens |
| Brand | `src/config/app.ts`, `brand.ts`, `benefits.ts`, `src/index.css` (paper and ink tokens), `src/assets/brand/` | Everything an organiser changes lives here or in `event_settings` |
| PWA | `vite.config.ts` (manifest), `src/sw.ts` | see [NOTIFICATIONS.md](NOTIFICATIONS.md) |
| Fixture renderer | `fixtures.html`, `src/fixtures/` | **dev/test only** (`vite --mode fixtures`): the real `App` with an in-memory Supabase-shaped client and synthetic data, used for the screenshots in [TOUR.md](TOUR.md); never built into `dist/` |

## Database (`supabase/migrations/`)

Migrations are applied in timestamp order; the platform migration `20260601000000_platform_settings.sql`
adds event settings, support contacts and the SSO-aware user trigger.

### Tables

| Table | Purpose | Key policies |
|---|---|---|
| `profiles` | guest record (names ar/en, e-mail, phone, flight group, room, `auth_provider`, avatar) | own row read/update; admins all |
| `profiles_public` | minimal public directory for the *Peers* screen | authenticated read |
| `user_roles` | `guest` / `admin` (`app_role`) | own roles read; admins manage; `has_role()` helper |
| `schedule_items` | every agenda entry: day, time, title ar/en, location, zone, `tab` (`venue`/`tournaments`/`program`), `agenda_class` (`mandatory`/`reserved`/`optional`/`break`), `is_organizer_reserved`, capacity, paid, `dont_miss`, active | authenticated read active; admins all |
| `guest_activity_status` | per guest "going / not going" per item | own; admins read all |
| `attendance_log` | QR check-ins (schedule items and experiences) | own; admins manage |
| `tournaments`, `tournament_registrations`, `tournament_teams`, `tournament_participants`, `tournament_matches`, `tournament_results` | brackets and registrations; SQL RPCs `generate_full_bracket`, `add_latecomers_to_bracket`, `assign_free_agents_to_teams`, `create_team_with_members`, `assign_random_room` | own registrations; admins manage |
| `room_inventory` | assignable seats and spaces with assignment state | admins manage; guests read own via profile |
| `flight_tickets` | ticket uploads per guest/group (storage) | own; admins manage |
| `restaurants`, `restaurant_reservations` | venues (optional `menu_url`), nightly quotas, bookings | authenticated read active; bookings own; admins all |
| `dress_code`, `group_hours` | content | authenticated read; admins manage |
| `notifications`, `notification_reads` | announcements (ar/en, url, schedule item ref) + read state | authenticated read; admins write; **trigger → push** |
| `push_subscriptions` | Web Push endpoints per device (unique endpoint, user agent) | own; service role |
| `ratings` | event ratings | own; admins read |
| `reminder_log` | dedupe for 15-minute reminders | service role |
| `event_photos` | memories wall (storage bucket `event-photos`, private) | authenticated via signed URLs |
| `event_settings` | single row: names, `start_date`, `days`, `timezone`, `sso_allowed_domains`, `rating_opens_at`, venue name | authenticated read; admins all |
| `support_contacts` | support roster for the Support screen | authenticated read active; admins all |
| `email_send_log`, `email_send_state`, `email_unsubscribe_tokens`, `suppressed_emails` | e-mail queue bookkeeping (pgmq) | service role |

### Enums

`app_role` (`guest`, `admin`) · `agenda_class` (`mandatory`, `reserved`, `optional`, `break`) · `schedule_tab` (`venue`, `tournaments`, `program`)

### Automation inside Postgres

| Mechanism | What it does |
|---|---|
| `handle_new_user()` trigger on `auth.users` | creates `profiles` row, copies IdP name/avatar, enforces `sso_allowed_domains`, grants `guest` |
| `notifications_send_push` trigger | `pg_net` POST → `send-push-notification` with the new row id (reads `app.settings.supabase_url` + Vault `edge_caller_key`) |
| `advance_match_winner()` trigger | walks tournament winners into the next round |
| `pg_cron` `navaar-schedule-reminders` (every minute) | calls `schedule-reminders` (service role) |
| `pg_cron` `process-email-queue` (every 5 s) | drains pgmq queues through `process-email-queue` (service role) |

## Edge Functions (`supabase/functions/`)

| Function | Caller | Responsibility |
|---|---|---|
| `auth-email-hook` | Supabase Auth (Standard-Webhooks signed) | renders + sends auth mail via `_shared/email-transport.ts`; honours `suppressed_emails` |
| `process-email-queue` | cron, service_role JWT | pgmq → transport, with TTL, retries and DLQ |
| `send-push-notification` | DB trigger (service_role) or signed-in user (`test_self` from the personal inbox) | Web Push fan-out |
| `schedule-reminders` | cron, service_role JWT | 15-minute reminders in the event timezone |
| `save-push-subscription` | authenticated user | stores a device subscription |
| `get-vapid-public-key` | public | public VAPID key |
| `invite-guest` | admin | `inviteUserByEmail` + profile names |
| `admin-create-user` | admin | create a user with a generated password / invite |
| `request-signup` | public | stores an access request for admin approval |
| `request-password-reset` | public | triggers a recovery mail |

Shared code: `_shared/email-transport.ts` (Resend / SMTP / console), `_shared/email-templates/` (React Email).

#### Edge function authorization

`verify_jwt = false` leaves enforcement to the function, so each machine-called function checks its caller itself:

| Function | Gateway (`config.toml`) | Caller check in code | Who may call |
|---|---|---|---|
| `auth-email-hook` | `verify_jwt = false` | Standard-Webhooks signature over `webhook-id/timestamp/signature` with `SEND_EMAIL_HOOK_SECRET`; `GET` previews need `EMAIL_PREVIEW_SECRET` | Supabase Auth only |
| `process-email-queue` | `verify_jwt = true` | parses the JWT and requires `role = service_role` | the cron only |
| `send-push-notification` | `verify_jwt = false` | `notification_id`/`user_ids` modes require `role = service_role`; `test_self` verifies the user JWT via `auth.getClaims` | DB trigger or reminder service (service role); a signed-in user for their own subscriptions |
| `schedule-reminders` | `verify_jwt = false` | requires `role = service_role` | the cron only |
| `save-push-subscription` | `verify_jwt = true` | user JWT; row is tied to the caller | any signed-in user (own device) |
| `get-vapid-public-key` | `verify_jwt = false` | none — returns the public VAPID key only | public by design |
| `invite-guest`, `admin-create-user` | `verify_jwt = true` | user JWT → `user_roles` admin check | admins |
| `request-signup`, `request-password-reset` | `verify_jwt = true` | anon JWT; generic responses (no account enumeration) | anyone with the publishable key |

## Design decisions worth knowing

- **RLS over API servers** — the typed supabase client plus policies is the whole data layer; Edge Functions exist only where secrets or fan-out are required.
- **Machine calls carry `service_role`** — the DB reads the key from Vault, never from SQL literals; functions reject anything else.
- **Auth links before React** — avoids races where the router consumes a URL before the session exists.
- **Offline shell first** — fonts and the hero animation are self-hosted/precached; pages fall back to the cached `index.html`; API calls never fake success offline.
- **Content is data** — programme, restaurants, rooms, support contacts and event settings live in Postgres; only brand and UI copy live in `src/config/`.
