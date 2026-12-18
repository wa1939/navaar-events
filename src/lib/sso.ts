/**
 * Single Sign-On (SSO) configuration
 * ----------------------------------
 * Navaar uses Supabase Auth's OAuth support, so any provider Supabase supports works. Built-in ids
 * (@supabase/supabase-js 2.120 `Provider` type): google, azure (Microsoft Entra ID), apple, keycloak,
 * github, gitlab, bitbucket, slack, slack_oidc, discord, linkedin, linkedin_oidc, spotify, twitch,
 * notion, zoom, kakao, twitter, x, facebook, figma, workos, fly. Any other OIDC/OAuth2 IdP — Okta,
 * Auth0, Ping, ADFS, Azure B2C … — is registered in the dashboard as a *custom* provider and
 * addressed as `custom:<name>` (e.g. `custom:okta`). There is no built-in `okta`, `oidc` or `web3` id.
 *
 * Configure via Vite env (see .env.example):
 *   VITE_AUTH_PROVIDERS=google,azure,custom:okta:Okta SSO
 *     → "Continue with Google", "Continue with Microsoft", "Continue with Okta SSO".
 *       Syntax per entry: `<provider-id>[:<custom-name>][:<button label>]`.
 *       `microsoft` is accepted as a friendly alias for Supabase's `azure`.
 *       Leave empty for e-mail-only mode.
 *   VITE_AUTH_PASSWORD_DISABLED=***   → hide the email + password form (SSO-only).
 *   VITE_AUTH_SCOPES="openid email profile"                 → extra OAuth scopes (optional)
 *   VITE_AUTH_QUERY_PARAMS=keycloak=org:acme|locale:en       → extra authorization params (optional)
 *
 * The provider itself (client id / secret / discovery URL) is configured in the
 * Supabase dashboard → Authentication → Providers. See docs/AUTHENTICATION.md.
 *
 * Not covered: SAML (`signInWithSSO`) is a Supabase Pro feature with a different call
 * shape and is intentionally not wired here.
 */
import type { Provider } from '@supabase/supabase-js';

export interface SsoProviderConfig {
  /** Supabase provider id sent to `signInWithOAuth` (e.g. `azure`, `custom:acme`) */
  id: Provider;
  /** Button label, e.g. "Google", "Microsoft" or "Acme SSO" */
  label: string;
  /** Which icon to draw (see SsoButtons.tsx) */
  icon: 'google' | 'microsoft' | 'apple' | 'okta' | 'keycloak' | 'oidc' | 'generic';
  /** OAuth scopes passed to the provider */
  scopes?: string;
  /** Extra query parameters appended to the authorization request */
  queryParams?: Record<string, string>;
}

const KNOWN: Record<string, { label: string; icon: SsoProviderConfig['icon']; scopes?: string; aliasFor?: string }> = {
  google: { label: 'Google', icon: 'google', scopes: 'openid email profile' },
  azure: { label: 'Microsoft', icon: 'microsoft' },
  microsoft: { label: 'Microsoft', icon: 'microsoft', aliasFor: 'azure' },
  apple: { label: 'Apple', icon: 'apple' },
  keycloak: { label: 'Keycloak', icon: 'keycloak' },
  github: { label: 'GitHub', icon: 'generic' },
  gitlab: { label: 'GitLab', icon: 'generic' },
  bitbucket: { label: 'Bitbucket', icon: 'generic' },
  slack: { label: 'Slack', icon: 'generic' },
  slack_oidc: { label: 'Slack', icon: 'generic' },
  discord: { label: 'Discord', icon: 'generic' },
  linkedin: { label: 'LinkedIn', icon: 'generic' },
  linkedin_oidc: { label: 'LinkedIn', icon: 'generic' },
  spotify: { label: 'Spotify', icon: 'generic' },
  twitch: { label: 'Twitch', icon: 'generic' },
  notion: { label: 'Notion', icon: 'generic' },
  twitter: { label: 'X (Twitter)', icon: 'generic' },
  x: { label: 'X (Twitter)', icon: 'generic' },
  facebook: { label: 'Facebook', icon: 'generic' },
  figma: { label: 'Figma', icon: 'generic' },
  zoom: { label: 'Zoom', icon: 'generic' },
  kakao: { label: 'Kakao', icon: 'generic' },
  workos: { label: 'WorkOS', icon: 'generic' },
  fly: { label: 'Fly.io', icon: 'generic' },
};

const titleCase = (s: string) => s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const parseProviders = (): SsoProviderConfig[] => {
  const raw = (import.meta.env.VITE_AUTH_PROVIDERS as string | undefined) ?? '';
  const defaultScopes = (import.meta.env.VITE_AUTH_SCOPES as string | undefined) ?? '';
  const qpRaw = (import.meta.env.VITE_AUTH_QUERY_PARAMS as string | undefined) ?? '';
  const queryParams = Object.fromEntries(
    qpRaw.split('|').filter(Boolean).map((pair) => {
      const [k, ...rest] = pair.split('=');
      return [k.trim(), rest.join('=').trim()];
    }),
  );

  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const parts = entry.split(':').map((p) => p.trim());
      let id: string;
      let label: string;
      let icon: SsoProviderConfig['icon'];

      if (parts[0].toLowerCase() === 'custom' && parts[1]) {
        // custom:<name>[:<label>] — Supabase "Custom OAuth / OIDC" provider (Okta, Auth0, Ping, …)
        id = `custom:${parts[1]}`;
        label = parts.slice(2).join(':') || titleCase(parts[1]);
        icon = parts[1].toLowerCase() === 'okta' ? 'okta' : 'oidc';
      } else {
        const known = KNOWN[parts[0].toLowerCase()];
        id = known?.aliasFor ?? parts[0].toLowerCase();
        label = parts.slice(1).join(':') || known?.label || titleCase(id);
        icon = known?.icon ?? 'generic';
      }

      return {
        id: id as Provider,
        label,
        icon,
        // Never send an empty scopes string — leave it undefined so supabase-js omits it.
        scopes: KNOWN[parts[0].toLowerCase()]?.scopes || defaultScopes || undefined,
        queryParams: Object.keys(queryParams).length ? queryParams : undefined,
      };
    });
};

/** Providers to render on the login screen, in configuration order. */
export const SSO_PROVIDERS: SsoProviderConfig[] = parseProviders();

/** When true the email + password form is hidden and only SSO buttons remain. */
export const SSO_ONLY: boolean = String(import.meta.env.VITE_AUTH_PASSWORD_DISABLED ?? '').toLowerCase() === 'true';

/** Supabase redirects back here after the IdP finishes. Must be allow-listed in the dashboard. */
export const SSO_CALLBACK_PATH = '/auth/callback';
export const getSsoRedirectTo = () => `${window.location.origin}${SSO_CALLBACK_PATH}`;
