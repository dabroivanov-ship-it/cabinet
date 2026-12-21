import type { ReactNode } from 'react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function ChartCard({ title, subtitle, action, className = '', children }: ChartCardProps) {
  return (
    <section
      className={`rounded-2xl border border-dark-700/60 bg-gradient-to-b from-dark-800/50 to-dark-900/40 p-4 shadow-[0_8px_30px_rgba(0,0,0,0.12)] sm:p-5 ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-dark-100 sm:text-base">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-dark-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
