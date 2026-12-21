export const SERIES_PALETTE = [
  '#818cf8',
  '#34d399',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#8b5cf6',
  '#f97316',
  '#14b8a6',
] as const;

export const PROVIDER_COLORS: Record<string, string> = {
  telegram: '#229ED9',
  email: '#34d399',
  vk: '#4C75A3',
  yandex: '#FC3F1D',
  google: '#4285F4',
  discord: '#5865F2',
};

export const PROVIDER_LABELS: Record<string, string> = {
  telegram: 'Telegram',
  email: 'Email',
  vk: 'VK',
  yandex: 'Yandex',
  google: 'Google',
  discord: 'Discord',
};

export const METHOD_LABELS: Record<string, string> = {
  telegram_stars: 'Telegram Stars',
  tribute: 'Tribute',
  yookassa: 'ЮKassa',
  cryptobot: 'CryptoBot',
  heleket: 'Heleket',
  mulenpay: 'MulenPay',
  pal24: 'Pal24',
  wata: 'WATA',
  platega: 'Platega',
  cloudpayments: 'CloudPayments',
  freekassa: 'FreeKassa',
  kassa_ai: 'Kassa AI',
  riopay: 'RioPay',
  severpay: 'SeverPay',
  rollypay: 'RollyPay',
  paypear: 'PayPear',
  overpay: 'OverPay',
  aurapay: 'AuraPay',
  manual: 'Manual',
  balance: 'Balance',
};

export function providerLabel(provider: string): string {
  const key = (provider || '').toLowerCase();
  return PROVIDER_LABELS[key] || provider || '—';
}

export function providerColor(provider: string, index: number): string {
  const key = (provider || '').toLowerCase();
  return PROVIDER_COLORS[key] || SERIES_PALETTE[index % SERIES_PALETTE.length];
}

export function methodLabel(method: string): string {
  const key = (method || '').toLowerCase();
  return METHOD_LABELS[key] || method || '—';
}

export function formatDay(date: string): string {
  if (!date) return '';
  const parts = date.split('-');
  if (parts.length < 3) return date;
  return `${parts[2]}.${parts[1]}`;
}

export function formatFullDay(date: string): string {
  if (!date) return '';
  const parts = date.split('-');
  if (parts.length < 3) return date;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.round(value * 100) / 100);
}

export function truncateLabel(label: string, max = 18): string {
  const value = String(label ?? '');
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export interface PivotSeries {
  key: string;
  name: string;
}

export interface PivotResult {
  data: Array<Record<string, string | number>>;
  series: PivotSeries[];
}

/**
 * Pivots flat daily rows (date, name, value) into wide chart rows.
 * Keeps the top N names and groups the rest under "other".
 */
export function pivotDailySeries(
  rows: Array<{ date: string; name: string; value: number }>,
  maxSeries = 6,
  otherLabel = 'Other',
): PivotResult {
  const totals = new Map<string, number>();
  for (const row of rows) {
    totals.set(row.name, (totals.get(row.name) || 0) + row.value);
  }

  const sortedNames = [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);
  const keptNames = sortedNames.slice(0, maxSeries);
  const hasOther = sortedNames.length > maxSeries;

  const nameToKey = new Map<string, string>();
  keptNames.forEach((name, index) => nameToKey.set(name, `s${index}`));
  const otherKey = `s${keptNames.length}`;

  const byDate = new Map<string, Record<string, string | number>>();
  for (const row of rows) {
    const entry = byDate.get(row.date) ?? { date: row.date };
    const key = nameToKey.get(row.name) ?? (hasOther ? otherKey : null);
    if (key) {
      entry[key] = Number(entry[key] ?? 0) + row.value;
    }
    byDate.set(row.date, entry);
  }

  const series: PivotSeries[] = keptNames.map((name, index) => ({
    key: `s${index}`,
    name,
  }));
  if (hasOther) {
    series.push({ key: otherKey, name: otherLabel });
  }

  const data = [...byDate.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  for (const entry of data) {
    for (const item of series) {
      if (entry[item.key] === undefined) entry[item.key] = 0;
    }
  }

  return { data, series };
}
