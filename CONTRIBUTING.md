# Contributing to Navaar

Thanks for considering a contribution. This document keeps the process predictable for everyone.

## Before you start

- Open or comment on an **issue** for anything larger than a typo fix, so we can agree on the approach.
- By contributing you agree that your contributions are licensed under the [MIT License](LICENSE) and that you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
- **Never** commit secrets, Supabase project URLs/keys, real personal data, or third-party brand assets. See `SECURITY.md`.

## Development setup

```bash
npm ci
cp .env.example .env            # your Supabase URL + publishable key
npm run dev                     # http://localhost:8080
```

Database + Edge Functions: follow [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md) once; afterwards `supabase db reset` reapplies migrations locally (requires Docker) and `supabase functions serve` runs the Deno functions locally.

## Quality gates (all must pass)

```bash
npm run typecheck   # tsc for the app and the service worker
npm run lint        # eslint + explicit-any budget (scripts/lint-budget.mjs)
npm test            # vitest (auth flow, SSO parsing)
npm run build       # production build incl. PWA service worker
npm run preview &   # then: node scripts/verify-browser.mjs  (headless Chromium)
```

CI runs the same steps on every push and pull request. The `any` budget may go **down**, never up — type it properly instead.

## Conventions

- **TypeScript everywhere**, `strict`-friendly code; no new `any`.
- Brand and event copy live in `src/config/` and the `event_settings` table — never hard-code an organiser's name, dates or contacts in components.
- Strings are bilingual: `t('عربي', 'English')` from `useLanguage()`. Keep Arabic natural and RTL-safe; don't use directional hacks unless the layout requires them.
- Database changes are new migrations under `supabase/migrations/` (timestamped, idempotent where possible). Update `src/integrations/supabase/types.ts` (`npm run supabase:types` against your project) and document the change in `docs/ARCHITECTURE.md`.
- Edge Functions must never embed URLs or keys — read them from environment / `app.settings` / Vault.
- Keep the PWA working offline: anything the shell needs must be precached (fonts are self-hosted for this reason).

## Pull requests

1. Fork, create a feature branch from `main`.
2. Make the change with tests where it matters (auth, scheduling, notifications).
3. Run the quality gates locally.
4. Fill in the PR template — **what**, **why**, **how you verified**, and anything a reviewer must know (migrations, secrets, breaking changes).

## Reporting security issues

Please do not open public issues for vulnerabilities — see [SECURITY.md](SECURITY.md).
