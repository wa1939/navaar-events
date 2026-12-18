import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import logoWhite from '@/assets/brand/logo-white.svg';
import { applyAuthCallbackSession, clearAuthCallbackUrl, getAuthCallbackParams, hasAuthCallbackParams, waitForAuthSession } from '@/lib/auth-flow';

const ResetPasswordPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [tokenReady, setTokenReady] = useState(false);
  const [checkingLink, setCheckingLink] = useState(true);

  useEffect(() => {
    let active = true;

    const initializeReset = async () => {
      const { email: callbackEmail } = getAuthCallbackParams(window.location);
      const hasCallback = hasAuthCallbackParams(window.location);

      if (callbackEmail && active) {
        setEmail(callbackEmail);
      }

      // Check if we already have a valid session (e.g. after a previous redirect)
      const { data: { session: existingSession } } = await supabase.auth.getSession();

      if (!hasCallback && !existingSession) {
        if (active) {
          toast.error(t('افتح رابط الاستعادة من البريد أولاً', 'Open the reset link from the email first'));
          navigate('/forgot-password', { replace: true });
        }
        return;
      }

      // Exchange the recovery token for a session NOW (one-time use)
      if (hasCallback) {
        const { error: sessionError } = await applyAuthCallbackSession(window.location);
        // Clear the URL immediately so the token can't be reused
        clearAuthCallbackUrl('/reset-password');

        if (sessionError) {
          if (active) {
            toast.error(t('رابط الاستعادة غير صالح أو انتهت صلاحيته', 'The reset link is invalid or has expired'));
            navigate('/forgot-password', { replace: true });
          }
          return;
        }

        const session = await waitForAuthSession();
        if (!session) {
          if (active) {
            toast.error(t('رابط الاستعادة غير صالح أو انتهت صلاحيته', 'The reset link is invalid or has expired'));
            navigate('/forgot-password', { replace: true });
          }
          return;
        }

        if (active) {
          setEmail((current) => current || session.user?.email || '');
        }
      }

      if (active) {
        setTokenReady(true);
        setCheckingLink(false);
      }
    };

    initializeReset();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenReady) {
      toast.error(t('افتح رابط الاستعادة من البريد أولاً', 'Open the reset link from the email first'));
      return;
    }
    if (password !== confirm) {
      toast.error(t('كلمات المرور غير متطابقة', 'Passwords do not match'));
      return;
    }
    if (password.length < 6) {
      toast.error(t('كلمة المرور قصيرة جداً', 'Password is too short'));
      return;
    }
    setLoading(true);

    // Session was already established in useEffect — just update the password
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setLoading(false);
      toast.error(t('انتهت صلاحية الجلسة، أعد طلب رابط الاستعادة', 'Session expired, request a new reset link'));
      navigate('/forgot-password', { replace: true });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t('تم تحديث كلمة المرور', 'Password updated'));
    navigate('/home');
  };

  if (checkingLink) return null;

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-6" dir={dir}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <img src={logoWhite} alt="Navaar" className="h-12 w-auto mb-3" />
          <h1 className="text-xl font-black text-primary-foreground">{t('كلمة مرور جديدة', 'Set a new password')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="password" placeholder={t('كلمة المرور الجديدة', 'New password')}
              value={password} onChange={e => setPassword(e.target.value)}
              className="pl-10 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/40"
              required minLength={6} />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input type="password" placeholder={t('تأكيد كلمة المرور', 'Confirm password')}
              value={confirm} onChange={e => setConfirm(e.target.value)}
              className="pl-10 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/40"
              required />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-wine text-primary-foreground font-bold h-12">
            {loading ? t('جارٍ الحفظ...', 'Saving...') : t('حفظ كلمة المرور', 'Save password')}
          </Button>
        </form>
      </motion.div>
    </div>
  );
};

export default ResetPasswordPage;
