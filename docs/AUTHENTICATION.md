# Authentication

[Back to Navaar](../README.md) · [Provider reference](#sso-single-sign-on) · [Check a deployment](#verify-a-sign-in)

An event invitation and an SSO domain rule do different jobs. Check them both before inviting attendees.

## Compare sign-in modes

<p align="center">
  <a href="assets/features/phone-login-en.png"><img src="assets/features/phone-login-en.png" alt="Sign in by email" width="241"></a>
  <a href="assets/features/sso-mixed-en-390.png"><img src="assets/features/sso-mixed-en-390.png" alt="Google, Microsoft and Okta next to email sign-in" width="241"></a>
  <a href="assets/features/sso-only-en-390.png"><img src="assets/features/sso-only-en-390.png" alt="Microsoft as the only sign-in button" width="241"></a>
</p>
<p align="center"><sub><b>1</b> Email and password &nbsp; · &nbsp; <b>2</b> Google, Microsoft and Okta &nbsp; · &nbsp; <b>3</b> Microsoft only</sub></p>

Each screenshot is from a separate production build at `/login` in a 390 px Chromium viewport. No session was created. See the [360 px mixed layout](assets/features/sso-mixed-ar-360.png) and [360 px provider-only layout](assets/features/sso-only-ar-360.png) in Arabic.

### Two URLs for OAuth and OpenID Connect

| Destination | Set it in | Value |
| --- | --- | --- |
| Provider → Supabase | Your provider’s web application | The callback shown in Supabase, normally `https://<project-ref>.supabase.co/auth/v1/callback` |
| Supabase → Navaar | Supabase Auth → URL Configuration → Redirect URLs | `https://event.example.org/auth/callback` (replace the example origin) |
| Local return | The development project’s Redirect URLs | `http://localhost:8080/auth/callback` if that is your actual Vite origin |

The provider returns to **Supabase**. Supabase then returns to **your app**. Match scheme, host, port and path exactly. Register the appropriate production Site URL separately. Use the callback shown by your project if you have a custom domain.

For [Microsoft Entra ID](https://supabase.com/docs/guides/auth/social-sign-in/auth-azure), choose Azure in Supabase and request the `email` scope. For a single-tenant app, the Azure Tenant URL is `https://login.microsoftonline.com/<tenant-id>`, not the OpenID discovery document. For [custom OIDC](https://supabase.com/docs/guides/auth/custom-oauth-providers), use the exact registered identifier, such as `custom:okta`. An OAuth domain hint does not enforce admission.

**No SAML flow is wired into Navaar.** If your provider supports both protocols, create an OIDC web client for this app. Otherwise keep the invitation and email flow.

### Reproduce the screens

First configure the [project and browser keys](GETTING-STARTED.md). The examples below are **alternative** sets of public Vite values. Replace the previous set rather than appending both. Put client secrets in Supabase, never in a `VITE_` variable. Restart `npm run dev` after changes; for a deployed site, rebuild and serve the new `dist/`.

**1 · Email sign-in.** Leave provider settings and the provider-only flag unset. Check that the password form is visible before making any changes.

**2 · Add a provider and keep the password form.** Enable the named providers in Supabase, then put these settings in `.env.local`. Remove providers you have not registered.

```dotenv
VITE_AUTH_PROVIDERS=google,azure,custom:okta:Okta
VITE_AUTH_SCOPES="openid email profile"
VITE_AUTH_PASSWORD_DISABLED=false
```

**3 · Show only the configured provider.** The third view offers only Microsoft. That is an OAuth sign-in. Neither a SAML connection nor a bare `oidc` provider name can be substituted here.

```dotenv
VITE_AUTH_PROVIDERS=azure
VITE_AUTH_SCOPES="openid email profile"
VITE_AUTH_PASSWORD_DISABLED=true
```

> **Keep a recovery path.** Verify sign-in in a separate browser before enabling `VITE_AUTH_PASSWORD_DISABLED`. Hiding the password form is a frontend setting, not an authentication policy. To restore the form, set the flag to `false` and rebuild. Check the server’s email policy separately.

## Verify a sign-in

1. Start with a test account in a non-production project. Confirm the provider returns to `/auth/callback` on the intended origin. Reload the app and verify the authenticated destination.
2. Use an attendee account to check the return to Plan. Confirm that a guest opening the host desk returns to `/home`. Configure the SSO domain policy separately from email invitations.
3. Cancel at the provider. Check that the app gives the user a way to retry. Then check a disallowed account against your configured policy and confirm that it cannot reach protected data.
4. Sign out and reopen a role-specific page. Check that it requires sign-in again. For an installed app, repeat the test after reopening it from the home screen.

Run the local sign-in checks after installing dependencies:

```sh
npm test -- --run src/test/sso.test.ts src/test/sso-contract.test.tsx
```

These checks use local test doubles. They do not validate a production tenant, its policy or provider-issued credentials.

---

Navaar is **invitation-first**: an organiser invites a guest by e-mail, the guest sets a password
from the link, and from then on signs in with e-mail + password. Optionally, guests can instead
use their organisation's identity through **SSO** (any Supabase OAuth provider). Everything runs on
Supabase Auth; the app never handles passwords itself.

## Flows

| Flow | Trigger | What happens |
|---|---|---|
| **Invite** | Admin → Guests → Invite (`invite-guest` Edge Function → `auth.admin.inviteUserByEmail`) | Supabase sends an *invite* e-mail (rendered by `auth-email-hook`). The link lands on `/set-password?type=invite&token_hash=…`; `auth-flow.ts` verifies the token and the guest chooses a password. |
| **Request an invite** | `/signup` (`request-signup` Edge Function) | An admin approves in the console; the guest then receives an invite. |
| **Sign in** | `/login` → `signInWithPassword` | Session persisted in `localStorage`; PKCE for all link-based flows (`flowType: 'pkce'`). |
| **Forgot / reset password** | `/forgot-password` → `request-password-reset` → `/reset-password` | Recovery e-mail → `verifyOtp({ type: 'recovery' })` → new password. |
| **SSO** | `/login` → `signInWithOAuth` | Browser redirects to the IdP, back to `/auth/callback?code=…`, the code is exchanged for a session, the guest lands on `/home`. |
| **Sign out** | Admin menu / home | `signOut()`; push subscriptions are kept so the device can be re-registered. |

Link handling happens **before React mounts** (`src/main.tsx` → `getAuthRedirectTarget`), so an
auth link can land on `/` or `/login` and still reach the right screen. Tokens are stripped from the
URL after use.

## Roles

- `user_roles(user_id, role)` with `app_role ∈ {guest, admin}`; `has_role(uid, 'admin')` is a
  `SECURITY DEFINER` helper used in RLS policies.
- Every new auth user gets the **guest** role from the `handle_new_user` trigger — for e-mail
  invites *and* SSO.
- Admins are bootstrapped manually: create the user in the dashboard, then
  `INSERT INTO public.user_roles (user_id, role) VALUES ('<uuid>', 'admin') ON CONFLICT DO NOTHING;`

## SSO (Single Sign-On)

### What is supported — and what it costs

Navaar signs people in through **Supabase Auth's OAuth 2.0 / OpenID Connect** support. That covers every
built-in provider — Google, Microsoft Entra ID (`azure`; `microsoft` works as an alias), Apple,
Keycloak, GitHub, GitLab, Bitbucket, Slack, Discord, LinkedIn, Spotify, Twitch, Notion, Zoom, Kakao,
X/Twitter, Facebook, Figma, WorkOS (the ids in the installed `@supabase/supabase-js` `Provider` type) —
and **any other OIDC/OAuth2 IdP** (Okta, Auth0, Ping, ADFS, Azure B2C, Zitadel, a company IdP…) added in the
dashboard as a *custom* provider with an identifier that must start with `custom:` (e.g. `custom:acme`).
Verified against the Supabase docs (Dec 2026): custom providers are created under
*Authentication → Providers → New Provider* with **Auto-discovery (OIDC)** (issuer URL) or manual OAuth2
endpoints, and are called with `signInWithOAuth({ provider: 'custom:acme' })` exactly like a built-in one.

**Prerequisites & cost**

| | OAuth / OIDC (what Navaar uses) | SAML 2.0 |
|---|---|---|
| Supabase plan | Check OAuth support and custom-provider limits for your project | **Pro plan and above**, disabled by default; billed per SSO MAU beyond the plan quota |
| What you need from the IdP | a client ID + client secret and (for OIDC) an issuer URL; for Keycloak 22+ the `openid` scope | SAML metadata / IdP setup, CLI-managed |
| Supported by Navaar | **yes** — env-driven buttons, PKCE callback, domain allow-list | **no** — `signInWithSSO({ domain })` has a different call shape (and `scopes`/`queryParams` are not accepted); not wired, not tested |

Note: Supabase does not link an SSO identity to an existing e-mail/password account automatically — the
same person using both gets two profiles unless [manual linking](https://supabase.com/docs/guides/auth/auth-manual-linking)
is enabled.

### 1. Configure the provider (Supabase dashboard → Authentication → Providers)

| Provider | Dashboard steps | Register this **redirect URI** at the IdP |
|---|---|---|
| Google | Enable *Google* · paste the OAuth **Client ID** and **Client Secret** of a consent screen with `email`, `profile` | `https://<PROJECT_REF>.supabase.co/auth/v1/callback` |
| Microsoft Entra ID | Enable *Azure* (provider id `azure`) · app-registration **Client ID**, **Secret**, optional tenant URL; request the `email` scope | same |
| Okta (not a built-in id) | **New Provider → Auto-discovery (OIDC)** · identifier `custom:okta` · **Client ID**, **Secret**, issuer `https://<okta-domain>/oauth2/default` → button `custom:okta:Okta SSO` | same — in the Okta app's *Sign-in redirect URIs* |
| Keycloak | Enable *Keycloak* · realm **URL** (issuer), **Client ID**, **Secret**; add scope `openid` via `VITE_AUTH_SCOPES` | same — in the Keycloak client's *Valid redirect URIs* |
| Any other OIDC (Auth0, Ping, ADFS, Zitadel, …) | **New Provider → Auto-discovery (OIDC)** · identifier `custom:<name>` (lowercase, 2–50 chars) · **Client ID**, **Client Secret**, **Issuer URL** · *Create and enable provider* | same — the form shows it as the read-only *Callback URL* |
| Any OAuth2-only provider (no discovery document) | **New Provider → manual OAuth2** · identifier `custom:<name>` · authorization / token / userinfo URLs | same |

Keep client secrets in the dashboard only; the frontend never sees them.

### 2. Show the buttons (frontend env)

```dotenv
# .env — comma list, syntax <provider-id>[:<custom-name>][:<button label>]
VITE_AUTH_PROVIDERS=google,azure,custom:acme:Acme SSO
# optional
VITE_AUTH_PASSWORD_DISABLED=false             # Keep the email form during setup
VITE_AUTH_SCOPES="openid email"               # extra scopes for every provider (Keycloak 22+ needs "openid")
# VITE_AUTH_QUERY_PARAMS="kc_idp_hint=corp|locale=en"   # extra authorization params (k=v|k=v)
```

`microsoft` is accepted as an alias for `azure`. Restart `npm run dev` after changing env vars (Vite
bakes them at build time; the production build must be rebuilt to change providers). The login screen
renders one "Continue with …" button per entry, in order, above the e-mail form (or alone in SSO-only
mode). While a sign-in is pending the other buttons are disabled. An empty `VITE_AUTH_PROVIDERS` renders
no SSO UI at all.

### 3. Allow the callback

1. Dashboard → **Authentication → URL Configuration**.
2. **Site URL**: `http://localhost:8080` for development, your production URL later.
3. **Redirect URLs**: add `http://localhost:8080/auth/callback` and `https://<your-app>/auth/callback`.

The app calls `signInWithOAuth` with `redirectTo = <origin>/auth/callback` (PKCE). If that URL is not
allow-listed, Supabase ignores it and sends the user to the Site URL instead — the classic "it signed in
but landed on the splash" symptom.

### 4. Restrict who can sign in (recommended)

```sql
UPDATE public.event_settings SET sso_allowed_domains = ARRAY['yourcompany.com'] WHERE id = 1;
```

Enforced **in the database** by `handle_new_user` (`20260601000000_platform_settings.sql`): an OAuth
sign-up whose e-mail domain is not listed raises `SSO_SIGNUP_DOMAIN_NOT_ALLOWED`, Supabase aborts the
sign-up and redirects to `/auth/callback?error=access_denied…`, and the callback page shows the reason
with a *Back to sign in* button. Leave the array empty to allow any domain. E-mail invitations are
unaffected by this list.

### 5. Role assignment

- Every new auth user — invited by e-mail **or** arriving through SSO — gets the `guest` role from `handle_new_user`.
- Admins are promoted by hand: *Dashboard → Authentication → Users* (the user exists after first sign-in or invitation), then
  `INSERT INTO public.user_roles (user_id, role) VALUES ('<uuid>', 'admin') ON CONFLICT DO NOTHING;`
- Guests who open `/admin/*` are redirected to `/home` by `AdminRoute` (verified in the fixture run `admin-guard-guest`).
- `profiles.auth_provider` records the provider (`google`, `azure`, `custom:acme`, …); display name and
  avatar are copied from the IdP's `user_metadata`. Arabic name, flight group and room are filled by the organiser.

### 6. Troubleshooting

| Symptom | Cause → fix |
|---|---|
| No SSO buttons | `VITE_AUTH_PROVIDERS` empty or build not restarted → set it, restart `npm run dev` / rebuild |
| `provider is not enabled` / `unsupported provider` | provider disabled in the dashboard, or a wrong id — use `azure` for Microsoft (`microsoft` is an app alias), or `custom:<name>` for a registered provider |
| Returns to the splash instead of the app after login | `/auth/callback` missing from **Redirect URLs** (step 3) |
| `Could not sign in with your account — Access was denied…` | domain allow-list rejected the e-mail (step 4) or the user cancelled at the IdP |
| `The sign-in link expired` on the callback page | the `?code=` was already consumed or took too long — start again from `/login` |
| Keycloak: `invalid_scope` | add `VITE_AUTH_SCOPES="openid"` |
| Two profiles for one person | SSO identity not linked to the e-mail account — see *manual linking* above |

### Testing notes (what is proven where)

- **Contract tests** — [`src/test/sso-contract.test.tsx`](../src/test/sso-contract.test.tsx) render the real `LoginPage`, `AuthCallbackPage`, `AuthProvider` and `SsoButtons` with the Supabase client mocked: provider ids sent (`custom:acme`, `azure` alias, `google`), `redirectTo = <origin>/auth/callback`, scopes / query params from env, SSO-only mode, pending-state disabling, callback success (`?code=` exchanged → `/home`) and callback error (`?error=access_denied` shown, no exchange). `src/test/sso.test.ts` covers env parsing; `src/test/auth-flow.test.ts` covers link routing.
- **Browser** — `scripts/verify-browser.mjs --full` asserts the provider-less login and the buttons rendered from env; `scripts/capture-features.mjs` produced the SSO screenshots at desktop and mobile sizes.
- **Not proven by any of the above:** a live sign-in exchange with a real IdP, the dashboard provider configuration, and the DB trigger that enforces the allow-list. A mocked client is not evidence of a live IdP — test once with real credentials after steps 1–3.

## Security notes

- PKCE for all token flows; `detectSessionInUrl` consumes `?code=` on boot, the callback page
  exchanges it only if no session exists (avoids "code already used").
- `service_role` keys never reach the browser; Edge Functions that act on behalf of the system
  (`invite-guest`, `admin-create-user`, `request-password-reset`) require an admin JWT or run
  unauthenticated only for the public "request invite" path with rate limiting in Supabase.
- Password reset links expire per your Supabase project settings; invite links follow the same setting.
