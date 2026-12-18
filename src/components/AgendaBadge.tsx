import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Database } from '@/integrations/supabase/types';

type AgendaClass = Database['public']['Enums']['agenda_class'];

interface AgendaBadgeProps {
  agendaClass: AgendaClass;
  size?: 'sm' | 'md';
}

const AgendaBadge: React.FC<AgendaBadgeProps> = ({ agendaClass, size = 'sm' }) => {
  const { t } = useLanguage();

  const config: Record<AgendaClass, { bg: string; label: string }> = {
    mandatory: { bg: 'bg-agenda-mandatory text-agenda-mandatory-fg', label: t('إلزامي', 'Required') },
    reserved: { bg: 'bg-agenda-reserved text-agenda-reserved-fg', label: t('حصري للمجموعة', 'Group Exclusive') },
    optional: { bg: 'bg-agenda-optional text-agenda-optional-fg', label: t('اختياري', 'Optional') },
    break: { bg: 'bg-agenda-break text-agenda-break-fg', label: t('استراحة', 'Break') },
  };

  const c = config[agendaClass];
  const sizeClass = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span className={`inline-block rounded-full font-semibold ${c.bg} ${sizeClass}`}>
      {c.label}
    </span>
  );
};

export default AgendaBadge;
