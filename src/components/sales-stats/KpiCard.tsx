import type { ReactNode } from 'react';

type KpiAccent = 'accent' | 'success' | 'warning' | 'error' | 'neutral';

interface KpiCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  accent?: KpiAccent;
  featured?: boolean;
  className?: string;
}

const ACCENT_STYLES: Record<KpiAccent, { tile: string; value: string; glow: string }> = {
  accent: {
    tile: 'border-accent-500/25 bg-accent-500/15 text-accent-300',
    value: 'text-dark-50',
    glow: 'from-accent-500/15',
  },
  success: {
    tile: 'border-success-500/25 bg-success-500/15 text-success-400',
    value: 'text-success-400',
    glow: 'from-success-500/15',
  },
  warning: {
    tile: 'border-warning-500/25 bg-warning-500/15 text-warning-400',
    value: 'text-warning-400',
    glow: 'from-warning-500/15',
  },
  error: {
    tile: 'border-error-500/25 bg-error-500/15 text-error-400',
    value: 'text-error-400',
    glow: 'from-error-500/15',
  },
  neutral: {
    tile: 'border-dark-600/60 bg-dark-700/50 text-dark-300',
    value: 'text-dark-50',
    glow: 'from-dark-500/10',
  },
};

export function KpiCard({
  label,
  value,
  icon,
  hint,
  accent = 'neutral',
  featured = false,
  className = '',
}: KpiCardProps) {
  const styles = ACCENT_STYLES[accent];
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-dark-700/60 bg-dark-800/40 p-4 sm:p-5 ${
        featured ? 'shadow-[0_10px_36px_rgba(0,0,0,0.18)]' : ''
      } ${className}`}
    >
      <div
        aria-hidden
        className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${styles.glow} to-transparent blur-2xl`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium uppercase tracking-[0.08em] text-dark-400">{label}</div>
          <div
            className={`mt-2 truncate font-display font-bold leading-none ${
              featured ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            } ${styles.value}`}
          >
            {value}
          </div>
          {hint && <div className="mt-2 text-xs text-dark-500">{hint}</div>}
        </div>
        {icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${styles.tile}`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
