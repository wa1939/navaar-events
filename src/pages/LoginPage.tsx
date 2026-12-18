import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import SsoButtons from '@/components/SsoButtons';
import { BrandLockup } from '@/components/BrandMark';
import { Lock, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { APP_TAGLINE, COPYRIGHT, EVENT } from '@/config/app';
import { formatEventDate } from '@/lib/event-day';
import { SSO_ONLY, SSO_PROVIDERS } from '@/lib/sso';

const LoginPage: React.FC = () => {
  const { t, lang, dir } = useLanguage();
  const { signIn, signInWithSso, session, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [ssoPending, setSsoPending] = useState<string | null>(null);

  if (!authLoading && session) return <Navigate to="/home" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error(t('البريد الإلكتروني أو كلمة المرور غير صحيحة', 'Invalid email or password'));
    } else {
      navigate('/home');
    }
  };

  const handleSso = async (provider: (typeof SSO_PROVIDERS)[number]) => {
    setSsoPending(provider.id);
    const { error } = await signInWithSso(provider);
    if (error) {
      setSsoPending(null);
      toast.error(t('تعذر بدء تسجيل الدخول، حاول مرة أخرى', 'Could not start sign-in, please try again'));
    }
    // On success supabase-js navigates to the provider; nothing else to do here.
  };

  const showEmailForm = !SSO_ONLY;
  const showSso = SSO_PROVIDERS.length > 0;
  const start = new Date(`${EVENT.startDate}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + EVENT.days - 1);
  const range = `${formatEventDate(start.toISOString().slice(0, 10), lang)} – ${formatEventDate(end.toISOString().slice(0, 10), lang)}`;

  return (
    <div className="min-h-screen bg-paper text-ink" dir={dir}>
      <div className="mx-auto grid min-h-screen max-w-6xl md:grid-cols-2">
        {/* Editorial cover (desktop) */}
        <aside className="hidden flex-col justify-between border-e border-ink/15 px-10 py-8 md:flex">
          <BrandLockup className="h-7" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">{EVENT.kind[lang]}</p>
            <h1 className="font-display mt-4 text-5xl font-extrabold leading-[1.02]">{EVENT.name[lang]}</h1>
            <p className="mt-3 text-xl font-bold text-rust">{range}</p>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-ink-soft">{t(APP_TAGLINE.ar, APP_TAGLINE.en)}</p>
          </div>
          <p className="text-xs text-ink-muted">{COPYRIGHT}</p>
        </aside>

        {/* Sign-in */}
        <main className="flex items-center px-5 py-10 md:px-14">
          <div className="w-full max-w-md">
            <div className="flex items-center justify-between gap-3 md:hidden">
              <BrandLockup className="h-7" />
              <LanguageSwitcher />
            </div>

            <h2 className="font-display mt-8 text-3xl font-extrabold md:mt-0">{t('تسجيل الدخول', 'Sign in')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {t(`${EVENT.name.ar} · ${range}`, `${EVENT.name.en} · ${range}`)}
            </p>
            <div className="rule mt-4" aria-hidden="true" />

            {showSso && (
              <>
                <div className="mt-6">
                  <SsoButtons providers={SSO_PROVIDERS} onPick={handleSso} busy={ssoPending !== null} pendingId={ssoPending} variant="light" />
                </div>
                {showEmailForm && (
                  <div className="my-5 flex items-center gap-3">
                    <div className="rule-soft flex-1" />
                    <span className="text-xs font-medium text-ink-muted">{t('أو بالبريد الإلكتروني', 'or with email')}</span>
                    <div className="rule-soft flex-1" />
                  </div>
                )}
              </>
            )}

            {showEmailForm && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <Mail className="absolute start-3 top-3 w-4 h-4 text-ink-muted" aria-hidden="true" />
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder={t('البريد الإلكتروني', 'Email')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="border-ink/25 bg-paper-card ps-10 text-ink placeholder:text-ink-muted"
                    required
                  />
                </div>
                <div className="relative">
                  <Lock className="absolute start-3 top-3 w-4 h-4 text-ink-muted" aria-hidden="true" />
                  <Input
                    type="password"
                    autoComplete="current-password"
                    placeholder={t('كلمة المرور', 'Password')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="border-ink/25 bg-paper-card ps-10 text-ink placeholder:text-ink-muted"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 border-0 bg-wine text-base font-bold text-paper hover:bg-wine-deep"
                >
                  {loading ? t('جارٍ الدخول...', 'Signing in...') : t('تسجيل الدخول', 'Sign in')}
                </Button>
              </form>
            )}

            {showEmailForm && (
              <div className="mt-6 flex flex-col items-start gap-3">
                <Link to="/forgot-password" className="text-sm text-ink-soft underline-offset-4 hover:text-rust hover:underline">
                  {t('نسيت كلمة المرور؟', 'Forgot your password?')}
                </Link>
                <Link to="/signup" className="text-sm text-ink-muted">
                  {t('ليس لديك حساب؟', "Don't have an account?")}{' '}
                  <span className="font-bold text-ink underline-offset-4 hover:text-rust hover:underline">{t('طلب دعوة', 'Request an invite')}</span>
                </Link>
              </div>
            )}

            <p className="mt-8 text-xs text-ink-muted">{t('هذا التطبيق متاح فقط للمدعوين', 'This app is available by invitation only')}</p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default LoginPage;
