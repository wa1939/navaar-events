import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { getAuthRedirectTarget } from '@/lib/auth-flow';
import { getSsoRedirectTo, type SsoProviderConfig } from '@/lib/sso';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Tables<'profiles'> | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  /** Start an OAuth / SSO flow. Supabase redirects the browser to the IdP and back to /auth/callback. */
  signInWithSso: (provider: SsoProviderConfig) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Tables<'profiles'> | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const lastSessionRef = useRef<Session | null>(null);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    setProfile(data);
  };

  const checkAdmin = async (userId: string) => {
    const { data } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
    setIsAdmin(!!data);
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
      await checkAdmin(user.id);
    }
  };

  const applySession = async (nextSession: Session | null, keepExisting = false) => {
    const stableSession = nextSession ?? (keepExisting ? lastSessionRef.current : null);
    lastSessionRef.current = stableSession;
    setSession(stableSession);
    setUser(stableSession?.user ?? null);
    if (stableSession?.user) {
      await fetchProfile(stableSession.user.id);
      await checkAdmin(stableSession.user.id);
    } else {
      setProfile(null);
      setIsAdmin(false);
    }
    setLoading(false);
  };

  const recoverSession = async (attempts = 8) => {
    for (let i = 0; i < attempts; i++) {
      const { data: { session: latest } } = await supabase.auth.getSession();
      if (latest) return latest;
      await new Promise((resolve) => window.setTimeout(resolve, 500));
    }
    return null;
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const path = window.location.pathname;
      const target = event === 'PASSWORD_RECOVERY' ? '/reset-password' : getAuthRedirectTarget(window.location);

      if (target && path !== target) {
        window.location.replace(target + window.location.search + window.location.hash);
        return;
      }

      if (!session && event === 'SIGNED_OUT') {
        const latest = await recoverSession();
        if (latest) {
          await applySession(latest);
          return;
        }
        if (lastSessionRef.current) {
          await applySession(null, true);
          return;
        }
      }

      await applySession(session);
    });

    supabase.auth.getSession().then(({ data: { session } }) => applySession(session));

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signInWithSso = async (provider: SsoProviderConfig) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: provider.id,
      options: {
        redirectTo: getSsoRedirectTo(),
        scopes: provider.scopes,
        queryParams: provider.queryParams,
      },
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, isAdmin, loading, signIn, signInWithSso, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
