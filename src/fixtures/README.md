# Fixture renderer (dev / test only)

Renders the **real app** — `src/App.tsx`, its routes, guards, menus and pages — against an in-memory,
Supabase-shaped client fed by a synthetic dataset, so screenshots and visual tests can run without a backend.

- Not part of the production bundle: only `fixtures.html` loads `src/fixtures/main.tsx`, and `fixtures.html`
  is not a build input. The alias to `src/fixtures/supabase.ts` is applied only with `--mode fixtures`.
- Synthetic data only (`data.ts`): fictional attendees, studio spaces and programme listings.
- No forged session, no auth bypass: the "session" is a plain local object inside this harness; the
  production `AuthContext`, `ProtectedRoute` and `AdminRoute` run unchanged.

```bash
npx vite --mode fixtures --port 4721 --strictPort --host 127.0.0.1
# guest view, Arabic
open 'http://127.0.0.1:4721/fixtures.html?at=/today&role=guest&lang=ar'
# organiser console, English
open 'http://127.0.0.1:4721/fixtures.html?at=/admin/schedule&role=admin&lang=en'
```

Query params: `at` (route to open), `role` (`guest` | `admin`), `lang` (`ar` | `en`), `now` (ISO instant; default `2027-09-10T10:40:00Z` — Day 1 of the example festival — so day numbers and date labels are deterministic).
`scripts/capture-features.mjs` drives it headlessly and writes `docs/assets/features/*.png`.

The stub implements the subset of the supabase-js query builder the pages use (`select`, `eq`, `neq`,
`gt/gte/lt`, `in`, `or`, `order`, `limit`, `single/maybeSingle`, `insert/update/delete`, `rpc`,
`storage.*`, `auth.*`). Add a method there if a page starts using one.
