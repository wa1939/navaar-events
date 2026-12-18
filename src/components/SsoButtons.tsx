import React from 'react';
import { KeyRound, Building2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { SsoProviderConfig } from '@/lib/sso';

/** Minimal, accurate provider marks (drawn inline — no icon fonts, no external requests). */
const ProviderIcon: React.FC<{ icon: SsoProviderConfig['icon']; className?: string }> = ({ icon, className = 'w-5 h-5' }) => {
  switch (icon) {
    case 'google':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.6z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-6-2.2-7-5.1l-3.9 3C3.1 21.3 7.2 24 12 24z" />
          <path fill="#FBBC05" d="M5 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3l-3.9-3C.4 8.3 0 10.1 0 12s.4 3.7 1.1 5.3l3.9-3z" />
          <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17 1.1 15.2 0 12 0 7.2 0 3.1 2.7 1.1 6.7l3.9 3c1-2.9 3.8-5 7-5z" />
        </svg>
      );
    case 'microsoft':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="1" y="1" width="10.5" height="10.5" fill="#F25022" />
          <rect x="12.5" y="1" width="10.5" height="10.5" fill="#7FBA00" />
          <rect x="1" y="12.5" width="10.5" height="10.5" fill="#00A4EF" />
          <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900" />
        </svg>
      );
    case 'apple':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16.7 12.9c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-0.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.6-1-2.7-3.9zM14.4 5.6c.7-.8 1.1-1.9 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" />
        </svg>
      );
    case 'okta':
      return <Building2 className={className} aria-hidden="true" />;
    case 'keycloak':
    case 'oidc':
      return <KeyRound className={className} aria-hidden="true" />;
    default:
      return <KeyRound className={className} aria-hidden="true" />;
  }
};

interface Props {
  providers: SsoProviderConfig[];
  onPick: (provider: SsoProviderConfig) => void;
  busy?: boolean;
  pendingId?: string | null;
  variant?: 'light' | 'dark';
}

/** "Continue with …" buttons. `variant="dark"` is for use on dark/gradient backgrounds. */
const SsoButtons: React.FC<Props> = ({ providers, onPick, busy = false, pendingId = null, variant = 'light' }) => {
  const { t } = useLanguage();
  if (!providers.length) return null;

  return (
    <div className="space-y-2.5">
      {providers.map((p) => {
        const isPending = busy && pendingId === p.id;
        const disabled = busy && !isPending;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p)}
            disabled={disabled}
            className={`w-full h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-3 transition border ${
              variant === 'light'
                ? 'bg-white text-[#282137] border-black/10 hover:bg-slate-50'
                : 'bg-white/95 text-[#282137] border-white/20 hover:bg-white'
            } ${disabled ? 'opacity-50' : ''}`}
          >
            {isPending ? (
              <span className="w-5 h-5 border-2 border-[#282137]/25 border-t-[#282137] rounded-full animate-spin" />
            ) : (
              <ProviderIcon icon={p.icon} />
            )}
            <span>{t(`المتابعة عبر ${p.label}`, `Continue with ${p.label}`)}</span>
          </button>
        );
      })}
    </div>
  );
};

export default SsoButtons;
