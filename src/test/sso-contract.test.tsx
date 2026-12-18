/**
 * SSO contract tests — the app's side of the OAuth flow, with the Supabase client mocked.
 *
 * These exercise the REAL LoginPage, AuthCallbackPage, AuthProvider and SsoButtons: which provider id
 * is sent, where the IdP is told to return, how SSO-only mode changes the form, and how the callback
 * page handles success and error. They do NOT prove anything about a live identity provider.
 */
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const h = vi.hoisted(() => {
  const fakeSession = () => ({
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
    expires_in: 3600,
    token_type: 'bearer',
    user: { id: 'user-1', email: 'guest@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, identities: [] },
  });
  const state: { session: ReturnType<typeof fakeSession> | null } = { session: null };
  const getSession = vi.fn(async () => ({ data: { session: state.session } }));
  const exchangeCodeForSession = vi.fn(async (_code: string) => {
    state.session = fakeSession();
    return { data: { session: state.session, user: state.session.user }, error: null };
  });
  const signInWithOAuth = vi.fn(async () => ({ data: { url: 'https://idp.example.test/authorize' }, error: null }));
  const supabase = {
    auth: {
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: () => undefined } } })),
      getSession,
      exchangeCodeForSession,
      signInWithOAuth,
      signInWithPassword: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn(() => ({ select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }) })),
    rpc: vi.fn(async () => ({ data: false, error: null })),
  };
  return { state, supabase, getSession, exchangeCodeForSession, signInWithOAuth };
});

vi.mock('@/integrations/supabase/client', () => ({ supabase: h.supabase }));
vi.mock('lottie-react', () => ({ default: () => null }));

type Mods = {
  LanguageProvider: React.FC<{ children: React.ReactNode }>;
  AuthProvider: React.FC<{ children: React.ReactNode }>;
  LoginPage: React.FC;
  AuthCallbackPage: React.FC;
};

/** sso.ts reads import.meta.env at module scope → reset modules and re-import after changing env. */
const load = async (): Promise<Mods> => {
  vi.resetModules();
  const [lang, auth, login, callback] = await Promise.all([
    import('@/contexts/LanguageContext'),
    import('@/contexts/AuthContext'),
    import('@/pages/LoginPage'),
    import('@/pages/AuthCallbackPage'),
  ]);
  return { LanguageProvider: lang.LanguageProvider, AuthProvider: auth.AuthProvider, LoginPage: login.default, AuthCallbackPage: callback.default };
};

const renderApp = (m: Mods) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <m.LanguageProvider>
        <m.AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<m.LoginPage />} />
              <Route path="/auth/callback" element={<m.AuthCallbackPage />} />
              <Route path="/home" element={<div>HOME ROUTE</div>} />
            </Routes>
          </BrowserRouter>
        </m.AuthProvider>
      </m.LanguageProvider>
    </QueryClientProvider>,
  );

const SSO_ENV_KEYS = ['VITE_AUTH_PROVIDERS', 'VITE_AUTH_PASSWORD_DISABLED', 'VITE_AUTH_SCOPES', 'VITE_AUTH_QUERY_PARAMS'] as const;
let ambientEnv: Record<string, string | undefined> = {};

const setEnv = (providers?: string, passwordDisabled?: string) => {
  delete import.meta.env.VITE_AUTH_PROVIDERS;
  delete import.meta.env.VITE_AUTH_PASSWORD_DISABLED;
  delete import.meta.env.VITE_AUTH_SCOPES;
  delete import.meta.env.VITE_AUTH_QUERY_PARAMS;
  if (providers !== undefined) import.meta.env.VITE_AUTH_PROVIDERS = providers;
  if (passwordDisabled !== undefined) import.meta.env.VITE_AUTH_PASSWORD_DISABLED = passwordDisabled;
};

describe('SSO contract (real login UI + callback page, Supabase client mocked)', () => {
  beforeEach(() => {
    localStorage.setItem('navaar-lang', 'en');
    h.state.session = null;
    h.signInWithOAuth.mockClear();
    h.exchangeCodeForSession.mockClear();
    window.history.replaceState({}, '', '/login');
    // Isolate every SSO input from the shell (vitest inherits VITE_* env) and restore it afterwards.
    ambientEnv = Object.fromEntries(SSO_ENV_KEYS.map((k) => [k, import.meta.env[k]]));
    setEnv('');
  });
  afterEach(() => {
    for (const k of SSO_ENV_KEYS) {
      if (ambientEnv[k] === undefined) delete import.meta.env[k];
      else import.meta.env[k] = ambientEnv[k];
    }
  });

  it('provider-less build shows only the e-mail + password form', async () => {
    setEnv('');
    const m = await load();
    renderApp(m);
    expect(await screen.findByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
    expect(screen.queryByText(/Continue with/)).toBeNull();
  });

  it('renders one "Continue with …" button per configured provider (Supabase ids, alias, custom OIDC)', async () => {
    setEnv('google,microsoft,custom:acme:Acme SSO');
    const m = await load();
    renderApp(m);
    const buttons = await screen.findAllByText(/Continue with/);
    expect(buttons.map((b) => b.textContent)).toEqual(['Continue with Google', 'Continue with Microsoft', 'Continue with Acme SSO']);
  });

  it('picking a provider sends the right id and returns to <origin>/auth/callback (PKCE flow)', async () => {
    setEnv('google,custom:acme:Acme SSO');
    const m = await load();
    renderApp(m);
    fireEvent.click(await screen.findByText('Continue with Acme SSO'));
    await waitFor(() => expect(h.signInWithOAuth).toHaveBeenCalledTimes(1));
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'custom:acme',
      options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: undefined, queryParams: undefined },
    });
    // While a sign-in is pending (the browser is being redirected to the IdP), other providers are disabled.
    expect(screen.getByText('Continue with Google').closest('button')).toBeDisabled();

    cleanup();
    h.signInWithOAuth.mockClear();
    renderApp(m);
    fireEvent.click(await screen.findByText('Continue with Google'));
    await waitFor(() => expect(h.signInWithOAuth).toHaveBeenCalledTimes(1));
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: 'openid email profile', queryParams: undefined },
    });
  });

  it('passes extra scopes / query params from env (e.g. Keycloak needs "openid")', async () => {
    setEnv('keycloak');
    import.meta.env.VITE_AUTH_SCOPES = 'openid email';
    import.meta.env.VITE_AUTH_QUERY_PARAMS = 'kc_idp_hint=corp|locale=en';
    const m = await load();
    renderApp(m);
    fireEvent.click(await screen.findByText('Continue with Keycloak'));
    await waitFor(() => expect(h.signInWithOAuth).toHaveBeenCalled());
    type Call = { provider: string; options: { redirectTo?: string; scopes?: string; queryParams?: Record<string, string> } };
    const call = (h.signInWithOAuth.mock.calls[0] as unknown as [Call])[0];
    expect(call.provider).toBe('keycloak');
    expect(call.options.redirectTo).toBe(`${window.location.origin}/auth/callback`);
    expect(call.options.scopes).toBe('openid email');
    expect(call.options.queryParams).toEqual({ kc_idp_hint: 'corp', locale: 'en' });
  });

  it('SSO-only mode (VITE_AUTH_PASSWORD_DISABLED=true) hides the password form — Okta as a registered custom provider', async () => {
    setEnv('custom:okta:Okta SSO', 'true');
    const m = await load();
    renderApp(m);
    expect(await screen.findByText('Continue with Okta SSO')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Password')).toBeNull();
    expect(screen.queryByPlaceholderText('Email')).toBeNull();
  });

  it('request shape: exact signInWithOAuth argument per configured provider (no live IdP involved)', async () => {
    const cases: Array<{ env: string; expect: Array<{ provider: string; options: Record<string, unknown> }> }> = [
      { env: 'google', expect: [{ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: 'openid email profile', queryParams: undefined } }] },
      { env: 'microsoft', expect: [{ provider: 'azure', options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: undefined, queryParams: undefined } }] },
      { env: 'custom:okta', expect: [{ provider: 'custom:okta', options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: undefined, queryParams: undefined } }] },
    ];
    for (const c of cases) {
      setEnv(c.env);
      const m = await load();
      const utils = renderApp(m);
      fireEvent.click(await screen.findByText(/Continue with/));
      await waitFor(() => expect(h.signInWithOAuth).toHaveBeenCalledTimes(1));
      // toEqual (not objectContaining): no extra keys, no empty strings — exactly what supabase-js documents.
      const sent = (h.signInWithOAuth.mock.calls[0] as unknown as [Record<string, unknown>])[0];
      expect(sent).toEqual(c.expect[0]);
      utils.unmount();
      cleanup();
      h.signInWithOAuth.mockClear();
    }
  });

  it('callback: an OAuth error (e.g. domain not allowed) is shown and no code is exchanged', async () => {
    setEnv('');
    const m = await load();
    window.history.replaceState({}, '', '/auth/callback?error=access_denied&error_description=Domain%20not%20allowed');
    renderApp(m);
    expect(await screen.findByText('Could not sign in with your account')).toBeInTheDocument();
    expect(screen.getByText('Domain not allowed')).toBeInTheDocument();
    expect(screen.getByText('Back to sign in')).toBeInTheDocument();
    expect(h.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('callback: ?code= is exchanged for a session and the user lands on /home', async () => {
    setEnv('');
    const m = await load();
    window.history.replaceState({}, '', '/auth/callback?code=abc123');
    renderApp(m);
    expect(await screen.findByText('HOME ROUTE', undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(h.exchangeCodeForSession).toHaveBeenCalledWith('abc123');
    expect(window.location.pathname).toBe('/home');
  });
});
