import React from 'react';
import { APP_NAME } from '@/config/app';

/**
 * The Navaar mark: a modular timetable glyph — an ink grid of session blocks with one
 * vermilion block set off the grid, like a block printed slightly out of register.
 */
export const BrandMark: React.FC<{ className?: string; title?: boolean }> = ({ className = 'h-8 w-8', title = false }) => (
  <svg viewBox="0 0 32 32" className={className} role="img" aria-label={title ? APP_NAME : undefined} aria-hidden={title ? undefined : true}>
    {title && <title>{APP_NAME}</title>}
    <rect x="2" y="4" width="12" height="9" fill="currentColor" />
    <rect x="2" y="16" width="7" height="12" fill="currentColor" />
    <rect x="12" y="16" width="12" height="5" fill="currentColor" opacity="0.55" />
    <rect x="12" y="24" width="8" height="4" fill="currentColor" opacity="0.55" />
    <rect x="19" y="4" width="11" height="9" fill="var(--vermilion, 12 100% 61%)" style={{ fill: '#ff6038' }} transform="translate(1.5 -1.5)" />
  </svg>
);

/** Horizontal lockup: mark + wordmark. */
export const BrandLockup: React.FC<{ className?: string; light?: boolean }> = ({ className = 'h-8', light = false }) => (
  <span className={`inline-flex items-center gap-2 ${className}`}>
    <BrandMark className="h-full w-auto" />
    <span className={`font-display text-lg font-extrabold leading-none ${light ? 'text-paper' : 'text-ink'}`}>{APP_NAME}</span>
  </span>
);

export default BrandMark;
