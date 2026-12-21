import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SALES_STATS } from '../../constants/salesStats';
import { IconCalendar } from './icons';

export interface SalesPeriodValue {
  days?: number;
  startDate?: string;
  endDate?: string;
}

interface PeriodSelectorProps {
  value: SalesPeriodValue;
  onChange: (period: SalesPeriodValue) => void;
}

function toInputDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toInputDate(date);
}

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const { t } = useTranslation();
  const [customOpen, setCustomOpen] = useState(false);
  const [startDate, setStartDate] = useState(value.startDate || '');
  const [endDate, setEndDate] = useState(value.endDate || '');

  const presetLabels: Record<number, string> = {
    7: t('admin.salesStats.period.week'),
    30: t('admin.salesStats.period.month'),
    90: t('admin.salesStats.period.quarter'),
    0: t('admin.salesStats.period.all'),
  };

  const handlePreset = (days: number) => {
    setCustomOpen(false);
    onChange({ days });
  };

  const handleCustomToggle = () => {
    if (customOpen) {
      setCustomOpen(false);
      onChange({ days: SALES_STATS.DEFAULT_PERIOD });
      return;
    }
    const initialStart =
      value.startDate || (value.days && value.days > 0 ? daysAgo(value.days) : daysAgo(30));
    const initialEnd = value.endDate || toInputDate(new Date());
    setStartDate(initialStart);
    setEndDate(initialEnd);
    setCustomOpen(true);
    onChange({ days: undefined, startDate: initialStart, endDate: initialEnd });
  };

  const updateCustom = (nextStart: string, nextEnd: string) => {
    setStartDate(nextStart);
    setEndDate(nextEnd);
    if (nextStart && nextEnd && nextStart <= nextEnd) {
      onChange({ days: undefined, startDate: nextStart, endDate: nextEnd });
    }
  };

  const isPresetActive = (days: number) => !customOpen && value.days === days;

  const buttonClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
      active
        ? 'bg-accent-500/20 text-accent-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
        : 'text-dark-400 hover:bg-dark-700/40 hover:text-dark-200'
    }`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-dark-700/60 bg-dark-800/40 p-1">
        {SALES_STATS.PERIOD_PRESETS.map((days) => (
          <button
            key={days}
            type="button"
            onClick={() => handlePreset(days)}
            className={buttonClass(isPresetActive(days))}
          >
            {presetLabels[days]}
          </button>
        ))}
        <button
          type="button"
          onClick={handleCustomToggle}
          className={`flex items-center gap-1.5 ${buttonClass(customOpen)}`}
        >
          <IconCalendar className="h-3.5 w-3.5" />
          {t('admin.salesStats.period.custom')}
        </button>
      </div>

      {customOpen && (
        <div className="flex items-center gap-2 rounded-xl border border-dark-700/60 bg-dark-800/40 px-2 py-1">
          <input
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(e) => updateCustom(e.target.value, endDate)}
            className="rounded-lg border border-dark-700 bg-dark-900 px-2 py-1 text-xs text-dark-200 [color-scheme:dark] focus:border-accent-500/40 focus:outline-none"
          />
          <span className="text-dark-500">—</span>
          <input
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => updateCustom(startDate, e.target.value)}
            className="rounded-lg border border-dark-700 bg-dark-900 px-2 py-1 text-xs text-dark-200 [color-scheme:dark] focus:border-accent-500/40 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
