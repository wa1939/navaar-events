import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { applyAuthCallbackSession, clearAuthCallbackUrl, getAuthCallbackParams, waitForAuthSession } from '@/lib/auth-flow';
import logoWhite from '@/assets/brand/logo-white.svg';
import { APP_NAME } from '@/config/app';

/**
 * Landing page for OAuth / SSO redirects (PKCE `?code=`) and OAuth errors.
 * Exchanges the code for a session (if supabase-js has not already done so on
 * boot), then sends the user to /home.
 */
const AuthCallbackPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [error, setError] = useState<{ title: string; detail?: string } | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      const { code, error: oauthError, errorDescription } = getAuthCallbackParams(window.location);

      if (oauthError) {
        setError({
          title: t('تعذر تسجيل الدخول بحسابك المؤسسي', 'Could not sign in with your account'),
          detail:
            errorDescription ||
            (oauthError === 'access_denied'
              ? t('تم رفض الوصول أو أن بريدك غير مسموح به لهذه الفعالية', 'Access was denied, or this email is not allowed for this event')
              : oauthError),
        });
        clearAuthCallbackUrl('/auth/callback');
        return;
      }

      try {
        if (code) {
          const { data: { session: existing } } = await supabase.auth.getSession();
          if (!existing) {
            await supabase.auth.exchangeCodeForSession(code);
          }
        }
        const session = await waitForAuthSession(6000);
        clearAuthCallbackUrl('/auth/callback');
        if (session) {
          navigate('/home', { replace: true });
          return;
        }
        setError({
          title: t('انتهت صلاحية رابط الدخول', 'The sign-in link expired'),
          detail: t('أعد المحاولة من صفحة تسجيل الدخول', 'Please try again from the sign-in page'),
        });
      } catch (e: any) {
        clearAuthCallbackUrl('/auth/callback');
        // The code may already have been consumed by supabase-js on boot — give the session a moment.
        const session = await waitForAuthSession(3000);
        if (session) {
          navigate('/home', { replace: true });
          return;
        }
        setError({ title: t('تعذر إكمال تسجيل الدخول', 'Could not finish signing in'), detail: e?.message });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Session may arrive through the AuthProvider slightly later than our own checks.
  useEffect(() => {
    if (!loading && session && !error) navigate('/home', { replace: true });
  }, [loading, session, error, navigate]);

  return (
    <div className="min-h-screen bg-ink flex flex-col items-center justify-center px-6 text-center" dir={dir}>
      <img src={logoWhite} alt={APP_NAME} className="h-14 w-auto mb-8 drop-shadow-lg" />
      {error ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm bg-white/10 border border-white/20 rounded-2xl p-5 text-primary-foreground">
          <AlertTriangle className="w-8 h-8 mx-auto mb-3 text-ochre" />
          <p className="font-bold text-sm">{error.title}</p>
          {error.detail && <p className="text-xs text-primary-foreground/75 mt-2 break-words">{error.detail}</p>}
          <button onClick={() => navigate('/login', { replace: true })} className="mt-5 w-full h-11 rounded-xl bg-white text-[#282137] font-bold text-sm">
            {t('العودة لتسجيل الدخول', 'Back to sign in')}
          </button>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-primary-foreground">
          <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-wine" />
          <p className="font-bold text-sm">{t('جارٍ تأمين جلستك...', 'Finishing sign in...')}</p>
        </motion.div>
      )}
    </div>
  );
};

export default AuthCallbackPage;
