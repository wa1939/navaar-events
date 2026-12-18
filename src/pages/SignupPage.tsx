import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, ChevronLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import logoWhite from '@/assets/brand/logo-white.svg';
import LanguageSwitcher from '@/components/LanguageSwitcher';

const SignupPage: React.FC = () => {
  const { t, dir } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.functions.invoke('request-signup', {
      body: { email, redirectTo: `${window.location.origin}/set-password` },
    });
    setLoading(false);
    if (error) {
      toast.error(t('حدث خطأ، حاول مرة أخرى', 'Something went wrong, please try again'));
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-ink flex flex-col px-6 py-10" dir={dir}>
      <div className="absolute top-4 right-4"><LanguageSwitcher variant="light" /></div>
      <button onClick={() => navigate('/login')} className="self-start text-primary-foreground/60 text-sm flex items-center gap-1">
        <ChevronLeft className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
        {t('عودة لتسجيل الدخول', 'Back to login')}
      </button>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-1 flex flex-col items-center justify-center w-full max-w-sm mx-auto">
        <img src={logoWhite} alt="Navaar" className="h-12 w-auto mb-3" />
        <h1 className="text-xl font-black text-primary-foreground">{t('إنشاء حساب', 'Create your account')}</h1>
        <p className="text-primary-foreground/60 text-sm mt-1 text-center">
          {t('أدخل بريدك المسجل ضمن قائمة المدعوين وسيصلك رابط تفعيل', 'Enter your invited email and we will send you an activation link')}
        </p>

        {sent ? (
          <div className="mt-8 w-full bg-primary-foreground/10 border border-primary-foreground/20 rounded-2xl p-5 text-center">
            <Mail className="w-10 h-10 text-primary-foreground mx-auto mb-3" />
            <p className="text-primary-foreground font-bold text-sm mb-1">{t('تحقق من بريدك', 'Check your inbox')}</p>
            <p className="text-primary-foreground/70 text-xs leading-relaxed">
              {t('إذا كان بريدك ضمن قائمة المدعوين، ستصلك رسالة بها رابط لتعيين كلمة السر.', 'If your email is on the invitation list, an activation link is on its way.')}
            </p>
            <Link to="/login" className="block mt-4 text-primary-foreground/80 text-xs underline">
              {t('عودة لتسجيل الدخول', 'Back to login')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 w-full mt-8">
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input
                type="email"
                placeholder={t('البريد الإلكتروني', 'Email')}
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="pl-10 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/40"
                required
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-wine text-primary-foreground font-bold h-12">
              {loading ? t('جارٍ الإرسال...', 'Sending...') : t('أرسل رابط التفعيل', 'Send activation link')}
            </Button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default SignupPage;
