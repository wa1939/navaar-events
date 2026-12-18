import React from 'react';

interface PageHeadProps {
  /** Small label above the title, e.g. "Day 2 · Saturday 11 September" */
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  /** Day-of-month numeral rendered oversized (editorial date typography). */
  dateNumeral?: string | number | null;
  /** Unit printed next to the numeral, e.g. "SEP" */
  dateUnit?: React.ReactNode;
  /** Actions on the trailing side (buttons, switcher). */
  actions?: React.ReactNode;
  /** Ink (dark) masthead instead of paper. */
  tone?: 'paper' | 'ink';
}

/**
 * Editorial page header shared by the inner pages: an eyebrow rule, oversized date type,
 * a confident title and a one-line lead. Replaces the animated hero headers.
 */
const PageHead: React.FC<PageHeadProps> = ({ eyebrow, title, lead, dateNumeral, dateUnit, actions, tone = 'paper' }) => {
  const dark = tone === 'ink';
  return (
    <header className={`relative px-5 md:px-10 pt-5 md:pt-8 pb-5 md:pb-7 ${dark ? 'bg-ink text-paper' : 'bg-paper text-ink'}`}>
      <div className="max-w-6xl mx-auto">
        <div className={`flex items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-[0.18em] ${dark ? 'text-paper/60' : 'text-ink-muted'}`}>
          <span className="flex items-center gap-3 min-w-0">
            <span className={`inline-block w-6 h-[3px] ${dark ? 'bg-vermilion' : 'bg-ink'}`} aria-hidden="true" />
            <span className="truncate">{eyebrow}</span>
          </span>
          {actions && <span className="flex items-center gap-2 shrink-0">{actions}</span>}
        </div>

        <div className="mt-4 md:mt-6 flex items-end justify-between gap-6">
          <div className="min-w-0">
            {dateNumeral != null && (
              <div className="flex items-baseline gap-2 leading-none select-none" aria-hidden="true">
                <span className={`font-display text-[72px] md:text-[112px] font-black leading-[0.85] ${dark ? 'text-paper' : 'text-ink'}`}>
                  {String(dateNumeral).padStart(2, '0')}
                </span>
                {dateUnit && <span className={`text-sm md:text-base font-bold uppercase tracking-[0.2em] ${dark ? 'text-vermilion' : 'text-rust'}`}>{dateUnit}</span>}
              </div>
            )}
            <h1 className={`font-display mt-3 text-[28px] md:text-[40px] font-extrabold leading-[1.05] ${dark ? 'text-paper' : 'text-ink'}`}>{title}</h1>
            {lead && <p className={`mt-2 text-sm md:text-base leading-relaxed max-w-2xl ${dark ? 'text-paper/70' : 'text-ink-soft'}`}>{lead}</p>}
          </div>
        </div>
        <div className={`rule mt-5 ${dark ? 'bg-paper/80' : ''}`} aria-hidden="true" />
      </div>
    </header>
  );
};

export default PageHead;
