/**
 * Theme-aware glass morphism color tokens.
 * Provides consistent colors for the glassmorphic card components
 * that work on both dark and light backgrounds.
 */
export function getGlassColors(isDark: boolean) {
  return {
    // Card container
    cardBg: isDark
      ? 'linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)'
      : 'linear-gradient(145deg, rgba(255,255,255,0.98) 0%, rgba(248,250,252,0.94) 100%)',
    cardBorder: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)',

    // Inner sections (cards within cards)
    innerBg: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.04)',
    innerBorder: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.06)',

    // Hover states
    hoverBg: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)',
    hoverBorder: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.1)',

    // Text
    text: isDark ? '#fff' : '#111827',
    textSecondary: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(17,24,39,0.55)',
    textMuted: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(17,24,39,0.42)',
    textFaint: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(17,24,39,0.28)',
    textGhost: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(17,24,39,0.08)',

    // Progress bar track
    trackBg: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)',
    trackBorder: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.06)',

    // Code blocks
    codeBg: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.045)',
    codeBorder: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.08)',

    // Glow effects — reduced in light mode
    glowAlpha: isDark ? '15' : '08',

    // Shadows for light mode depth
    shadow: isDark ? 'none' : '0 2px 16px rgba(15,23,42,0.06), 0 0 0 1px rgba(15,23,42,0.04)',
  };
}
