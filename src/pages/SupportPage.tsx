import React from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/contexts/LanguageContext';
import BottomNav from '@/components/BottomNav';
import { supabase } from '@/integrations/supabase/client';
import { Phone, Mail, MessageSquare, Headphones, CircleHelp } from 'lucide-react';
import { ORGANIZER } from '@/config/app';

/**
 * Support roster is data, not code: rows in `support_contacts` (managed by admins).
 * Falls back to the organiser's support e-mail from src/config/app.ts.
 */
type SupportContact = {
  id: string;
  name_ar: string | null;
  name_en: string | null;
  role_ar: string | null;
  role_en: string | null;
  email: string;
  phone: string | null;
  teams: boolean;
  sort_order: number;
};

const SupportPage: React.FC = () => {
  const { t, lang, dir } = useLanguage();

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['support_contacts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_contacts')
        .select('id, name_ar, name_en, role_ar, role_en, email, phone, teams, sort_order')
        .eq('is_active', true)
        .order('sort_order');
      if (error) throw error;
      return (data || []) as SupportContact[];
    },
  });

  const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
  const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };
  const getTeamsLink = (email: string) => `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}`;
  const telHref = (phone?: string | null) => (phone ? (phone.startsWith('+') ? `tel:${phone}` : `tel:+966${phone.replace(/^0/, '')}`) : undefined);

  return (
    <div className="min-h-screen bg-background pb-24" dir={dir}>
      <div className="px-4 pt-6 pb-2">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-wine flex items-center justify-center">
            <Headphones className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{t('فريق الدعم', 'Support Team')}</h1>
            <p className="text-xs text-muted-foreground">{t('تواصل معنا في أي وقت', 'Reach out anytime')}</p>
          </div>
        </div>
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="px-4 space-y-3 mt-2">
        {isLoading && <p className="text-sm text-muted-foreground animate-pulse px-2">{t('جارٍ التحميل...', 'Loading...')}</p>}

        {!isLoading && contacts.length === 0 && (
          <div className="bg-card rounded-2xl p-5 shadow-card border border-border text-center">
            <CircleHelp className="w-8 h-8 mx-auto mb-3 text-primary" />
            <p className="font-bold text-sm">{t('فريق الدعم سيتوفر قريبًا', 'Support contacts will appear here')}</p>
            <a href={`mailto:${ORGANIZER.supportEmail}`} className="text-xs text-primary underline-offset-4 hover:underline mt-2 inline-block">
              {ORGANIZER.supportEmail}
            </a>
          </div>
        )}

        {contacts.map((contact) => {
          const name = (lang === 'ar' ? contact.name_ar : contact.name_en) || contact.name_ar || contact.name_en || contact.email;
          const role = (lang === 'ar' ? contact.role_ar : contact.role_en) || contact.role_ar || contact.role_en;
          const tel = telHref(contact.phone);
          return (
            <motion.div key={contact.id} variants={item} className="bg-card rounded-2xl p-4 shadow-card border border-border space-y-3">
              <div>
                <p className="font-bold text-sm">{name}</p>
                {role && <p className="text-xs text-muted-foreground">{role}</p>}
                <p className="text-xs text-muted-foreground">{contact.email}</p>
              </div>

              <div className="flex gap-2">
                {tel && (
                  <a
                    href={tel}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 font-bold text-xs active:scale-95 transition-transform"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {t('اتصال', 'Call')}
                  </a>
                )}
                {contact.teams && (
                  <a
                    href={getTeamsLink(contact.email)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs active:scale-95 transition-transform"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {t('تيمز', 'Teams')}
                  </a>
                )}
                <a
                  href={`mailto:${contact.email}`}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-muted border border-border text-foreground font-bold text-xs active:scale-95 transition-transform"
                >
                  <Mail className="w-3.5 h-3.5" />
                  {t('بريد', 'Email')}
                </a>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <BottomNav />
    </div>
  );
};

export default SupportPage;
