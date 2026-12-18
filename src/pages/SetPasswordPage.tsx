import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { CalendarRange, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { applyAuthCallbackSession, clearAuthCallbackUrl, getAuthCallbackParams, hasAuthCallbackParams, waitForAuthSession } from '@/lib/auth-flow';

const SetPasswordPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [tokenReady, setTokenReady] = useState(false);
  const [checkingLink, setCheckingLink] = useState(true);

  useEffect(() => {
    let active = true;

    const initializeSetPassword = async () => {
      const { email: callbackEmail } = getAuthCallbackParams(window.location);
      const hasCallback = hasAuthCallbackParams(window.location);

      if (callbackEmail && active) {
        setEmail(callbackEmail);
      }

      const { data: { session: existingSession } } = await supabase.auth.getSession();

      if (!hasCallback && !existingSession) {
        if (active) {
          toast.error(t('افتح رابط التفعيل من البريد أولاً', 'Open the activation link from the email first'));
          navigate('/login', { replace: true });
        }
        return;
      }

      // Exchange the invite token for a session NOW (one-time use)
      if (hasCallback) {
        const { error: sessionError } = await applyAuthCallbackSession(window.location);
        clearAuthCallbackUrl('/set-password');

        if (sessionError) {
          if (active) {
            toast.error(t('رابط التفعيل غير صالح أو انتهت صلاحيته', 'The activation link is invalid or has expired'));
            navigate('/signup', { replace: true });
          }
          return;
        }

        const session = await waitForAuthSession();
        if (!session) {
          if (active) {
            toast.error(t('رابط التفعيل غير صالح أو انتهت صلاحيته', 'The activation link is invalid or has expired'));
            navigate('/signup', { replace: true });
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

    initializeSetPassword();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenReady) {
      toast.error(t('افتح رابط التفعيل من البريد أولاً', 'Open the activation link from the email first'));
      return;
    }
    if (password !== confirmPassword) {
      toast.error(t('كلمات المرور غير متطابقة', 'Passwords do not match'));
      return;
    }
    if (password.length < 6) {
      toast.error(t('كلمة المرور قصيرة جداً', 'Password is too short'));
      return;
    }
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setLoading(false);
      toast.error(t('انتهت صلاحية الجلسة، أعد طلب رابط التفعيل', 'Session expired, request a new activation link'));
      navigate('/signup', { replace: true });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      toast.error(error.message);
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').update({ activated_at: new Date().toISOString() }).eq('id', user.id);
      }
      toast.success(t('تم تعيين كلمة المرور بنجاح!', 'Password set successfully!'));
      navigate('/home');
    }
    setLoading(false);
  };

  if (checkingLink) return null;

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-6" dir={dir}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-wine flex items-center justify-center mb-4">
            <CalendarRange className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-black text-primary-foreground">{t('أهلًا بك في Navaar', 'Welcome to Navaar')}</h1>
          <p className="text-primary-foreground/60 text-sm mt-1">{t('أنشئ كلمة مرور لتفعيل حسابك', 'Create a password to activate your account')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              type="password"
              placeholder={t('كلمة المرور', 'Password')}
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="pl-10 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/40"
              required
              minLength={6}
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              type="password"
              placeholder={t('تأكيد كلمة المرور', 'Confirm Password')}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              className="pl-10 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/40"
              required
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-wine text-primary-foreground font-bold h-12">
            {loading ? t('جارٍ الحفظ...', 'Saving...') : t('تفعيل الحساب', 'Activate Account')}
          </Button>
        </form>
      </motion.div>
    </div>
  );
};

export default SetPasswordPage;
