# Security policy

## Supported versions

Only the `main` branch receives security fixes. Pin to a tagged release if you need stability.

## Reporting a vulnerability

**Please do not open a public GitHub issue for a vulnerability.**

Use GitHub's private vulnerability reporting on this repository (*Security → Report a vulnerability*), or write to the maintainers privately. Include a description, the affected component, reproduction steps, and — if possible — a patch. Please coordinate disclosure privately; this project does not offer a guaranteed response time.

## What counts

- Anything that lets a guest read or modify another guest's data (RLS bypass, missing policy, insecure `SECURITY DEFINER` function).
- Ways to call Edge Functions without the required role (service-role checks on `schedule-reminders`, `send-push-notification`, `process-email-queue`).
- Secret leakage paths (keys in build output, logs, or client bundles).
- Auth-flow issues: open redirects on `redirect_to`, OAuth callback handling, token leakage in URLs.

Out of scope: self-hosted misconfiguration (public buckets, disabled RLS, shared service keys), DoS, social engineering.

## Hardening checklist for operators

- Keep RLS enabled on every table; review policies after adding tables.
- Rotate `service_role` keys if they ever appear in a client bundle, log or repository.
- Restrict SSO with `event_settings.sso_allowed_domains` so only your organisation's identities can sign in.
- Add your production URL(s) to Supabase *Authentication → URL Configuration* and remove unused redirect URLs.
- Verify your sending domain before switching `EMAIL_PROVIDER` from `console` to `resend`/`smtp`.
