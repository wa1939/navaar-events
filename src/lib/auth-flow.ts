import type { Session } from '@supabase/supabase-js';

export type AuthFlowType = 'invite' | 'recovery' | 'signup';

const AUTH_FLOW_TYPES = new Set<AuthFlowType>(['invite', 'recovery', 'signup']);
const RESET_PATHS = new Set(['/reset-password']);
const SET_PASSWORD_PATHS = new Set(['/set-password']);

const parseParams = (value: string) => {
  const normalized = value.startsWith('#') || value.startsWith('?') ? value.slice(1) : value;
  return new URLSearchParams(normalized);
};

export const getAuthCallbackParams = (location: Location = window.location) => {
  const searchParams = parseParams(location.search);
  const hashParams = parseParams(location.hash);
  const rawType = searchParams.get('type') ?? hashParams.get('type');
  const explicitType = rawType && AUTH_FLOW_TYPES.has(rawType as AuthFlowType) ? (rawType as AuthFlowType) : null;
  const inferredType = RESET_PATHS.has(location.pathname)
    ? 'recovery'
    : SET_PASSWORD_PATHS.has(location.pathname)
      ? 'invite'
      : null;
  const type = explicitType ?? inferredType;

  return {
    type,
    tokenHash: searchParams.get('token_hash') ?? hashParams.get('token_hash'),
    token: searchParams.get('token') ?? hashParams.get('token'),
    code: searchParams.get('code') ?? hashParams.get('code'),
    accessToken: hashParams.get('access_token') ?? searchParams.get('access_token'),
    refreshToken: hashParams.get('refresh_token') ?? searchParams.get('refresh_token'),
    email: searchParams.get('email') ?? hashParams.get('email'),
    // OAuth flows bounce errors back on the query string (e.g. domain not allowed, IdP misconfigured).
    error: searchParams.get('error') ?? hashParams.get('error'),
    errorDescription: searchParams.get('error_description') ?? searchParams.get('error_description'),
  };
};

export const hasAuthCallbackParams = (location: Location = window.location) => {
  const { tokenHash, token, code, accessToken, refreshToken } = getAuthCallbackParams(location);

  return Boolean(tokenHash || token || code || (accessToken && refreshToken));
};

export const AUTH_CALLBACK_PATH = '/auth/callback';

/**
 * Where an auth link should land before React mounts:
 *  - OAuth / SSO (`?code=` without an email token) or an OAuth error → /auth/callback
 *  - recovery / invite / signup tokens → the page that consumes them
 */
export const getAuthRedirectTarget = (location: Location = window.location) => {
  const { type, tokenHash, token, code, accessToken, refreshToken, error } = getAuthCallbackParams(location);
  const hasAuthParams = Boolean(tokenHash || token || code || (accessToken && refreshToken));

  if (!hasAuthParams && !error) {
    return null;
  }

  if (!tokenHash && !token && (code || error)) {
    return AUTH_CALLBACK_PATH;
  }

  if (!type) {
    return '/reset-password';
  }

  return type === 'recovery' ? '/reset-password' : '/set-password';
};

export const applyAuthCallbackSession = async (location: Location = window.location) => {
  const { supabase } = await import('@/integrations/supabase/client');
  const { type, tokenHash, token, code, accessToken, refreshToken, email } = getAuthCallbackParams(location);

  if (tokenHash && type) {
    return supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
  }

  if (token && type && email) {
    return supabase.auth.verifyOtp({
      type,
      token,
      email,
    });
  }

  if (code) {
    return supabase.auth.exchangeCodeForSession(code);
  }

  if (accessToken && refreshToken) {
    return supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
  }

  return { data: { session: null, user: null }, error: null };
};

export const waitForAuthSession = async (timeoutMs = 4000): Promise<Session | null> => {
  const { supabase } = await import('@/integrations/supabase/client');
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session) {
    return session;
  }

  return await new Promise((resolve) => {
    let settled = false;

    const finish = (value: Session | null, subscription?: { unsubscribe: () => void }) => {
      if (settled) return;
      settled = true;
      subscription?.unsubscribe();
      resolve(value);
    };

    const timer = window.setTimeout(async () => {
      const {
        data: { session: latestSession },
      } = await supabase.auth.getSession();
      finish(latestSession ?? null, subscription);
    }, timeoutMs);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!nextSession) return;
      window.clearTimeout(timer);
      finish(nextSession, subscription);
    });
  });
};

export const clearAuthCallbackUrl = (pathname: string = window.location.pathname) => {
  window.history.replaceState(null, '', pathname);
};
