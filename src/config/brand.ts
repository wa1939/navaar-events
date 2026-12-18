/** Solid brand values for places that need a raw colour (canvas, SVG, inline styles). No gradients. */
export const BRAND_COLORS = {
  paper: '#faf8f2',
  sheet: '#fffdf8',
  ink: '#282137',
  inkSoft: '#453f55',
  wine: '#6e1f3b',
  vermilion: '#ff6038',
  rust: '#bd3b12',
  ochre: '#93700f',
  ochreSoft: '#f3e3b5',
  blush: '#f6e4dc',
  white: '#ffffff',
} as const;

/** Primary call-to-action fill (deep wine, paper type) for inline styles. */
export const CTA_FILL = BRAND_COLORS.wine;
