import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { useChartColors } from '../../hooks/useChartColors';
import { formatCompact, formatDay, SERIES_PALETTE, truncateLabel } from './helpers';

type ChartRow = Record<string, string | number>;

function tooltipStyles(colors: ReturnType<typeof useChartColors>) {
  return {
    contentStyle: {
      backgroundColor: colors.tooltipBg,
      border: `1px solid ${colors.tooltipBorder}`,
      borderRadius: 12,
      fontSize: 12,
      padding: '8px 12px',
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
    },
    labelStyle: { color: colors.label, fontWeight: 600, marginBottom: 4 },
    itemStyle: { padding: 0, color: colors.label },
  };
}

function useEmptyLabel() {
  const { t } = useTranslation();
  return t('admin.salesStats.noData', 'Нет данных');
}

function EmptyChart({ height, label }: { height: number; label: string }) {
  return (
    <div
      className="flex items-center justify-center text-xs text-dark-500"
      style={{ height }}
    >
      {label}
    </div>
  );
}

export interface SeriesConfig {
  key: string;
  name: string;
  color: string;
}

interface AreaSeriesChartProps {
  data: ChartRow[];
  series: SeriesConfig[];
  xKey?: string;
  height?: number;
  valueFormatter?: (value: number) => string;
  xTickFormatter?: (value: string) => string;
  yTickFormatter?: (value: number) => string;
  stacked?: boolean;
  showLegend?: boolean;
}

export function AreaSeriesChart({
  data,
  series,
  xKey = 'date',
  height = 250,
  valueFormatter = (value) => String(value),
  xTickFormatter = formatDay,
  yTickFormatter = formatCompact,
  stacked = false,
  showLegend = true,
}: AreaSeriesChartProps) {
  const colors = useChartColors();
  const emptyLabel = useEmptyLabel();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  if (!data.length) return <EmptyChart height={height} label={emptyLabel} />;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <defs>
            {series.map((item, index) => (
              <linearGradient
                key={item.key}
                id={`sales-area-${uid}-${index}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor={item.color} stopOpacity={0.35} />
                <stop offset="95%" stopColor={item.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} strokeOpacity={0.45} vertical={false} />
          <XAxis
            dataKey={xKey}
            tickFormatter={(value) => xTickFormatter(String(value))}
            tick={{ fontSize: 11, fill: colors.tick }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={(value) => yTickFormatter(Number(value))}
            tick={{ fontSize: 11, fill: colors.tick }}
            axisLine={false}
            tickLine={false}
            width={48}
            allowDecimals={false}
          />
          <Tooltip
            {...tooltipStyles(colors)}
            formatter={(value, name) => [valueFormatter(Number(value)), String(name)]}
            labelFormatter={(label) => xTickFormatter(String(label))}
          />
          {showLegend && series.length > 1 && (
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 12, color: colors.tick, paddingTop: 8 }}
            />
          )}
          {series.map((item, index) => (
            <Area
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.name}
              stroke={item.color}
              strokeWidth={2}
              fill={`url(#sales-area-${uid}-${index})`}
              stackId={stacked ? 'stack' : undefined}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: colors.tooltipBg }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface BarDatum {
  name: string;
  value: number;
}

interface HorizontalBarChartProps {
  data: BarDatum[];
  color?: string;
  height?: number;
  valueFormatter?: (value: number) => string;
  colored?: boolean;
}

export function HorizontalBarChart({
  data,
  color = SERIES_PALETTE[0],
  height,
  valueFormatter = (value) => String(value),
  colored = false,
}: HorizontalBarChartProps) {
  const colors = useChartColors();
  const emptyLabel = useEmptyLabel();
  const chartHeight = height ?? Math.max(200, data.length * 44 + 36);

  if (!data.length) return <EmptyChart height={chartHeight} label={emptyLabel} />;

  return (
    <div style={{ width: '100%', height: chartHeight }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 28, left: 4, bottom: 4 }}
          barCategoryGap={10}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} strokeOpacity={0.35} horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(value) => formatCompact(Number(value))}
            tick={{ fontSize: 11, fill: colors.tick }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={116}
            tickFormatter={(value) => truncateLabel(String(value))}
            tick={{ fontSize: 11, fill: colors.label }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            {...tooltipStyles(colors)}
            cursor={{ fill: colors.grid, fillOpacity: 0.15 }}
            formatter={(value) => valueFormatter(Number(value))}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
            {data.map((entry, index) => (
              <Cell
                key={`${entry.name}-${index}`}
                fill={colored ? SERIES_PALETTE[index % SERIES_PALETTE.length] : color}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface DonutDatum {
  name: string;
  value: number;
  color?: string;
}

interface DonutChartProps {
  data: DonutDatum[];
  height?: number;
  valueFormatter?: (value: number) => string;
  centerLabel?: string;
}

export function DonutChart({
  data,
  height = 210,
  valueFormatter = (value) => String(value),
  centerLabel,
}: DonutChartProps) {
  const colors = useChartColors();
  const emptyLabel = useEmptyLabel();
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (!data.length || total <= 0) {
    return <EmptyChart height={height} label={emptyLabel} />;
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: height, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="88%"
              paddingAngle={3}
              cornerRadius={4}
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell
                  key={`${entry.name}-${index}`}
                  fill={entry.color || SERIES_PALETTE[index % SERIES_PALETTE.length]}
                />
              ))}
            </Pie>
            <Tooltip
              {...tooltipStyles(colors)}
              formatter={(value, name) => [valueFormatter(Number(value)), String(name)]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="text-lg font-bold text-dark-50">{formatCompact(total)}</div>
          {centerLabel && (
            <div className="max-w-[86px] text-[10px] uppercase tracking-wide text-dark-400">
              {centerLabel}
            </div>
          )}
        </div>
      </div>
      <ul className="flex w-full min-w-0 flex-1 flex-col gap-1.5">
        {data.map((entry, index) => (
          <li key={`${entry.name}-${index}`} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: entry.color || SERIES_PALETTE[index % SERIES_PALETTE.length],
                }}
              />
              <span className="truncate text-dark-300">{entry.name}</span>
            </span>
            <span className="shrink-0 font-semibold text-dark-100">{valueFormatter(entry.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface BarLineChartProps {
  data: ChartRow[];
  bar: { key: string; name: string; color: string; formatter?: (value: number) => string };
  line: { key: string; name: string; color: string; formatter?: (value: number) => string };
  xKey?: string;
  height?: number;
  xTickFormatter?: (value: string) => string;
}

export function BarLineChart({
  data,
  bar,
  line,
  xKey = 'date',
  height = 250,
  xTickFormatter = formatDay,
}: BarLineChartProps) {
  const colors = useChartColors();
  const emptyLabel = useEmptyLabel();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  if (!data.length) return <EmptyChart height={height} label={emptyLabel} />;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} strokeOpacity={0.45} vertical={false} />
          <XAxis
            dataKey={xKey}
            tickFormatter={(value) => xTickFormatter(String(value))}
            tick={{ fontSize: 11, fill: colors.tick }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            yAxisId="left"
            tickFormatter={(value) => formatCompact(Number(value))}
            tick={{ fontSize: 11, fill: colors.tick }}
            axisLine={false}
            tickLine={false}
            width={48}
            allowDecimals={false}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tickFormatter={(value) => formatCompact(Number(value))}
            tick={{ fontSize: 11, fill: colors.tick }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            {...tooltipStyles(colors)}
            formatter={(value, name) => {
              const numeric = Number(value);
              if (String(name) === bar.name) {
                return [(bar.formatter || String)(numeric), bar.name];
              }
              if (String(name) === line.name) {
                return [(line.formatter || String)(numeric), line.name];
              }
              return [String(value), String(name)];
            }}
            labelFormatter={(label) => xTickFormatter(String(label))}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 12, color: colors.tick, paddingTop: 8 }}
          />
          <Bar
            yAxisId="left"
            dataKey={bar.key}
            name={bar.name}
            fill={bar.color}
            radius={[5, 5, 0, 0]}
            maxBarSize={22}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey={line.key}
            name={line.name}
            stroke={line.color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: colors.tooltipBg }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
