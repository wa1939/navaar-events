import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLanguage } from '@/contexts/LanguageContext';
import { PanelsTopLeft, Share, PlusSquare, Bell } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

const IosInstallPrompt: React.FC<Props> = ({ open, onClose }) => {
  const { t, dir } = useLanguage();

  const steps = [
    {
      icon: <PanelsTopLeft className="w-6 h-6" />,
      title: t('افتح الرابط في Safari', 'Open the link in Safari'),
      hint: t('افتح الرابط مباشرة في المتصفح، وليس من داخل تطبيق آخر', 'Open the link directly in the browser, not inside another app'),
    },
    {
      icon: <Share className="w-6 h-6" />,
      title: t('اضغط زر المشاركة', 'Tap the Share button'),
      hint: t('المربع مع السهم في أسفل Safari', 'The square with arrow at the bottom of Safari'),
    },
    {
      icon: <PlusSquare className="w-6 h-6" />,
      title: t('اختر إضافة للشاشة الرئيسية', 'Choose Add to Home Screen'),
      hint: t('اسحب القائمة للأعلى إذا لم تظهر', 'Swipe the menu up if you do not see it'),
    },
    {
      icon: <Bell className="w-6 h-6" />,
      title: t('افتح الأيقونة الجديدة وفعّل الإشعارات', 'Open the new icon and allow notifications'),
      hint: t('ارجع لهذه الصفحة واضغط السماح بالإشعارات', 'Return here and tap Allow notifications'),
    },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir={dir} className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center">
            {t('تشغيل الإشعارات على آيفون', 'Turn on iPhone notifications')}
          </DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground text-center -mt-2">
          {t(
            'آيفون يشغّل الإشعارات فقط من التطبيق بعد إضافته للشاشة الرئيسية.',
            'iPhone notifications work only after the app is added to the home screen.'
          )}
        </p>
        <div className="space-y-3 mt-2">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-3 bg-primary/5 border border-primary/15 rounded-xl p-3">
              <div className="w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                {s.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">{s.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.hint}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground/80 text-center mt-1">
          {t('يتطلب iOS 16.4 أو أحدث', 'Requires iOS 16.4 or later')}
        </p>
      </DialogContent>
    </Dialog>
  );
};

export default IosInstallPrompt;
