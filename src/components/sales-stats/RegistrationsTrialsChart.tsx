import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { SALES_STATS } from '../../constants/salesStats';
import { useChartColors } from '../../hooks/useChartColors';

export interface RegistrationsTrialsDay {
  date: string;
  registrations: number;
  trials: number;
}

interface RegistrationsTrialsChartProps {
  data: RegistrationsTrialsDay[];
  title: string;
  registrationsLabel: string;
  trialsLabel: string;
  height?: number;
}

interface ChartPoint extends RegistrationsTrialsDay {
  label: string;
  conversion: number;
}

function ChartTooltip({
  active,
  payload,
  label,
  registrationsLabel,
  trialsLabel,
  colors,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChartPoint }>;
  label?: string | number;
  registrationsLabel: string;
  trialsLabel: string;
  colors: ReturnType<typeof useChartColors>;
}) {
  if (!active || !payload?.length) return null;

  const point = payload[0]?.payload as ChartPoint | undefined;
  const registrations = point?.registrations ?? 0;
  const trials = point?.trials ?? 0;
  const conversion = registrations > 0 ? Math.round((trials / registrations) * 100) : 0;

  return (
    <div
      className="rounded-xl border border-dark-600/80 bg-dark-900/95 px-3.5 py-3 shadow-xl backdrop-blur-sm"
      style={{ minWidth: 168 }}
    >
      <p className="mb-2 text-xs font-medium text-dark-300">{String(label ?? '')}</p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs text-dark-400">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: colors.referrals,
                boxShadow: `0 0 8px ${colors.referrals}`,
              }}
            />
            {registrationsLabel}
          </span>
          <span className="text-sm font-semibold tabular-nums text-dark-100">{registrations}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-xs text-dark-400">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: colors.earnings, boxShadow: `0 0 8px ${colors.earnings}` }}
            />
            {trialsLabel}
          </span>
          <span className="text-sm font-semibold tabular-nums text-success-400">{trials}</span>
        </div>
      </div>
      {registrations > 0 && (
        <p className="mt-2 border-t border-dark-700/80 pt-2 text-[11px] text-dark-500">
          {conversion}% → {trialsLabel.toLowerCase()}
        </p>
      )}
    </div>
  );
}

export function RegistrationsTrialsChart({
  data,
  title,
  registrationsLabel,
  trialsLabel,
  height = 280,
}: RegistrationsTrialsChartProps) {
  const { t, i18n } = useTranslation();
  const colors = useChartColors();
  const chartId = 'registrations-trials';

  const chartData = useMemo<ChartPoint[]>(
    () =>
      data.map((item) => {
        const registrations = item.registrations;
        const trials = item.trials;
        return {
          ...item,
          label: new Date(item.date + 'T00:00:00').toLocaleDateString(i18n.language, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          }),
          conversion: registrations > 0 ? Math.round((trials / registrations) * 100) : 0,
        };
      }),
    [data, i18n.language],
  );

  const totals = useMemo(
    () =>
      data.reduce(
        (acc, d) => ({
          registrations: acc.registrations + d.registrations,
          trials: acc.trials + d.trials,
        }),
        { registrations: 0, trials: 0 },
      ),
    [data],
  );

  const periodConversion =
    totals.registrations > 0 ? Math.round((totals.trials / totals.registrations) * 100) : 0;

  if (data.length === 0) {
    return (
      <div className="bento-card overflow-hidden">
        <h4 className="mb-3 text-sm font-semibold text-dark-200">{title}</h4>
        <div className="flex items-center justify-center text-sm text-dark-400" style={{ height }}>
          {t('common.noData')}
        </div>
      </div>
    );
  }

  return (
    <div className="bento-card relative overflow-hidden">
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-30 blur-3xl"
        style={{ background: `radial-gradient(circle, ${colors.referrals}40, transparent 70%)` }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full opacity-25 blur-3xl"
        style={{ background: `radial-gradient(circle, ${colors.earnings}50, transparent 70%)` }}
        aria-hidden
      />

      <div className="relative mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="text-sm font-semibold text-dark-100">{title}</h4>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-dark-800/80 px-2.5 py-1 text-[11px] text-dark-400">
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: colors.referrals }} />
              {registrationsLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-dark-800/80 px-2.5 py-1 text-[11px] text-dark-400">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors.earnings }} />
              {trialsLabel}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <div className="rounded-xl border border-dark-700/60 bg-dark-900/50 px-3 py-2 text-center">
            <p className="text-lg font-bold tabular-nums leading-none text-accent-400">
              {totals.registrations}
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wide text-dark-500">
              {registrationsLabel}
            </p>
          </div>
          <div className="rounded-xl border border-dark-700/60 bg-dark-900/50 px-3 py-2 text-center">
            <p className="text-lg font-bold tabular-nums leading-none text-success-400">
              {totals.trials}
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wide text-dark-500">
              {trialsLabel}
            </p>
          </div>
          <div className="rounded-xl border border-dark-700/60 bg-dark-900/50 px-3 py-2 text-center">
            <p className="text-lg font-bold tabular-nums leading-none text-warning-400">
              {periodConversion}%
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wide text-dark-500">CR</p>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id={`${chartId}-bar`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.referrals} stopOpacity={0.95} />
              <stop offset="100%" stopColor={colors.referrals} stopOpacity={0.35} />
            </linearGradient>
            <filter id={`${chartId}-glow`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <CartesianGrid
            strokeDasharray={SALES_STATS.GRID_DASH}
            stroke={colors.grid}
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: colors.tick, fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            interval={chartData.length > 14 ? Math.floor(chartData.length / 7) : 0}
            angle={chartData.length > 21 ? -35 : 0}
            textAnchor={chartData.length > 21 ? 'end' : 'middle'}
            height={chartData.length > 21 ? 48 : 28}
          />
          <YAxis
            tick={{ fill: colors.tick, fontSize: SALES_STATS.AXIS.TICK_FONT_SIZE }}
            tickLine={false}
            axisLine={false}
            width={SALES_STATS.AXIS.WIDTH}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.04)', radius: 8 }}
            content={({ active, payload, label }) => (
              <ChartTooltip
                active={active}
                payload={payload}
                label={label}
                registrationsLabel={registrationsLabel}
                trialsLabel={trialsLabel}
                colors={colors}
              />
            )}
          />
          <Bar
            dataKey="registrations"
            name={registrationsLabel}
            fill={`url(#${chartId}-bar)`}
            radius={[6, 6, 0, 0]}
            maxBarSize={chartData.length > 20 ? 14 : 28}
            animationDuration={700}
            animationEasing="ease-out"
          />
          <Line
            type="monotone"
            dataKey="trials"
            name={trialsLabel}
            stroke={colors.earnings}
            strokeWidth={2.5}
            dot={{
              r: 3,
              fill: colors.earnings,
              stroke: colors.tooltipBg,
              strokeWidth: 2,
            }}
            activeDot={{
              r: 6,
              fill: colors.earnings,
              stroke: colors.tooltipBg,
              strokeWidth: 2,
              filter: `url(#${chartId}-glow)`,
            }}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
