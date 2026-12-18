import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BellRing, BellOff, Smartphone, ShieldAlert, Send } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import IosInstallPrompt from './IosInstallPrompt';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const EnablePushCard: React.FC = () => {
  const { t } = useLanguage();
  const { status, busy, enable, disable } = usePushNotifications();
  const [showIos, setShowIos] = useState(false);
  const [testing, setTesting] = useState(false);

  const handleClick = async () => {
    if (status === 'ios-needs-install') { setShowIos(true); return; }
    if (status === 'denied') {
      toast.error(t(
        'الإشعارات محظورة من إعدادات المتصفح. الرجاء السماح بها يدوياً.',
        'Notifications are blocked in your browser settings. Please allow them manually.'
      ));
      return;
    }
    if (status === 'enabled') {
      const ok = await disable();
      if (ok) toast.success(t('تم إيقاف الإشعارات', 'Notifications disabled'));
    } else {
      const ok = await enable();
      if (ok) toast.success(t('تم تفعيل الإشعارات بنجاح', 'Push notifications enabled'));
      else toast.error(t('تعذر تفعيل الإشعارات', 'Could not enable notifications'));
    }
  };

  const sendTest = async () => {
    setTesting(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-push-notification', {
        body: { test_self: true },
      });
      if (error) throw error;
      const sent = (data as any)?.sent ?? 0;
      if (sent > 0) {
        toast.success(t(
          `تم إرسال تنبيه تجريبي (${sent}). إذا لم يصلك خلال ثوانٍ، تحقق من إعدادات الإشعارات للمتصفح في نظام التشغيل.`,
          `Test sent to ${sent} device(s). If it doesn't arrive in seconds, check your OS notification settings for this browser.`
        ));
      } else {
        toast.error(t('لا يوجد جهاز مشترك. فعّل الإشعارات أولاً.', 'No subscribed device. Enable notifications first.'));
      }
    } catch (e: any) {
      toast.error(e.message || 'failed');
    } finally {
      setTesting(false);
    }
  };

  if (status === 'unsupported') return null;

  const isOn = status === 'enabled';

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl p-4 border-2 shadow-card flex items-start gap-3 ${
          isOn ? 'bg-primary/5 border-primary/30' : 'bg-card border-border'
        }`}
      >
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
          isOn ? 'bg-primary/15 text-primary' :
          status === 'denied' ? 'bg-destructive/10 text-destructive' :
          status === 'ios-needs-install' ? 'bg-amber-500/10 text-amber-600' :
          'bg-foreground/5 text-foreground/70'
        }`}>
          {status === 'denied' ? <ShieldAlert className="w-5 h-5" /> :
           status === 'ios-needs-install' ? <Smartphone className="w-5 h-5" /> :
           isOn ? <BellRing className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-sm">
            {isOn
              ? t('الإشعارات مفعّلة على هذا الجهاز', 'Push notifications are on for this device')
              : status === 'denied'
                ? t('الإشعارات محظورة', 'Notifications blocked')
                : status === 'ios-needs-install'
                  ? t('فعّل الإشعارات على آيفون', 'Enable notifications on iPhone')
                  : t('فعّل الإشعارات الفورية', 'Turn on push notifications')}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            {isOn
              ? t('سيصلك تنبيه فوري حتى لو كان التطبيق مغلقاً.', 'You will get an instant alert even when the app is closed.')
              : status === 'denied'
                ? t('افتح إعدادات المتصفح واسمح بالإشعارات لهذا الموقع.', 'Open your browser settings and allow notifications for this site.')
                : status === 'ios-needs-install'
                  ? t('افتح الرابط في Safari ثم أضف التطبيق للشاشة الرئيسية لتفعيل الإشعارات.', 'Open the link in Safari, then add the app to your home screen to enable notifications.')
                  : t('تابع تغييرات الجدول حتى عند إغلاق التطبيق.', 'Get program updates and live alerts the moment they happen — even when the app is closed.')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={handleClick}
              disabled={busy}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                isOn
                  ? 'bg-foreground/10 text-foreground hover:bg-foreground/15'
                  : 'bg-wine text-primary-foreground'
              } disabled:opacity-50`}
            >
              {busy
                ? t('لحظة...', 'Working...')
                : isOn
                  ? t('إيقاف الإشعارات', 'Turn off')
                  : status === 'ios-needs-install'
                    ? t('عرض الخطوات', 'Show steps')
                    : t('السماح بالإشعارات', 'Allow notifications')}
            </button>
            {isOn && (
              <button
                onClick={sendTest}
                disabled={testing}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-primary/10 text-primary hover:bg-primary/15 transition disabled:opacity-50 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {testing ? t('جارٍ الإرسال...', 'Sending...') : t('إرسال تنبيه تجريبي', 'Send test notification')}
              </button>
            )}
          </div>
        </div>
      </motion.div>

      <IosInstallPrompt open={showIos} onClose={() => setShowIos(false)} />
    </>
  );
};

export default EnablePushCard;
