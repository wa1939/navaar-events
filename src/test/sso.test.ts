import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Every SSO input is an `import.meta.env.VITE_AUTH_*` key read at module scope by src/lib/sso.ts.
 * Vitest inherits the shell's VITE_* variables, so an ambient VITE_AUTH_PROVIDERS would otherwise leak
 * into the "defaults" test. Each test therefore starts from a clean slate and the original values are
 * restored afterwards — the suite passes both with and without SSO configured in the environment.
 */
const SSO_ENV_KEYS = ['VITE_AUTH_PROVIDERS', 'VITE_AUTH_PASSWORD_DISABLED', 'VITE_AUTH_SCOPES', 'VITE_AUTH_QUERY_PARAMS'] as const;
let ambient: Record<string, string | undefined> = {};

describe('SSO provider parsing (src/lib/sso.ts)', () => {
  beforeEach(() => {
    ambient = Object.fromEntries(SSO_ENV_KEYS.map((k) => [k, import.meta.env[k]]));
    for (const k of SSO_ENV_KEYS) delete import.meta.env[k];
  });
  afterEach(() => {
    for (const k of SSO_ENV_KEYS) {
      if (ambient[k] === undefined) delete import.meta.env[k];
      else import.meta.env[k] = ambient[k];
    }
  });

  const load = async () => {
    vi.resetModules();
    return await import('@/lib/sso');
  };

  it('defaults to e-mail-only (no providers, password form shown) — regardless of ambient env', async () => {
    const mod = await load();
    expect(mod.SSO_PROVIDERS).toEqual([]);
    expect(mod.SSO_ONLY).toBe(false);
    expect(mod.getSsoRedirectTo()).toContain('/auth/callback');
  });

  it('parses a comma list with Supabase ids, aliases and labels', async () => {
    import.meta.env.VITE_AUTH_PROVIDERS = 'google, microsoft , keycloak:Staff Keycloak';
    const mod = await load();
    expect(mod.SSO_PROVIDERS.map((p) => p.id)).toEqual(['google', 'azure', 'keycloak']);
    expect(mod.SSO_PROVIDERS[1].label).toBe('Microsoft');
    expect(mod.SSO_PROVIDERS[2].label).toBe('Staff Keycloak');
    expect(mod.SSO_PROVIDERS[0].scopes).toContain('openid');
  });

  it('maps custom:<name>[:label] to Supabase custom OIDC providers (Okta is custom:okta, not built-in)', async () => {
    import.meta.env.VITE_AUTH_PROVIDERS = 'custom:acme:Acme SSO, custom:ping, custom:okta';
    const mod = await load();
    expect(mod.SSO_PROVIDERS.map((p) => p.id)).toEqual(['custom:acme', 'custom:ping', 'custom:okta']);
    expect(mod.SSO_PROVIDERS.map((p) => p.label)).toEqual(['Acme SSO', 'Ping', 'Okta']);
    expect(mod.SSO_PROVIDERS.map((p) => p.icon)).toEqual(['oidc', 'oidc', 'okta']);
  });

  it('never sends an empty scopes string', async () => {
    import.meta.env.VITE_AUTH_PROVIDERS = 'custom:acme';
    const mod = await load();
    expect(mod.SSO_PROVIDERS[0].scopes).toBeUndefined();
    expect(mod.SSO_PROVIDERS[0].queryParams).toBeUndefined();
  });

  it('SSO-only mode hides the password form', async () => {
    import.meta.env.VITE_AUTH_PROVIDERS = 'custom:okta';
    import.meta.env.VITE_AUTH_PASSWORD_DISABLED = 'true';
    const mod = await load();
    expect(mod.SSO_ONLY).toBe(true);
  });

  afterAll(() => {
    // Every test ran with a clean slate; after the final afterEach the shell's values are back.
    for (const k of SSO_ENV_KEYS) expect(import.meta.env[k]).toEqual(ambient[k]);
  });
});
