import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { SalesStatsParams } from '../../api/adminSalesStats';
import { salesStatsApi } from '../../api/adminSalesStats';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';
import { AreaSeriesChart } from './Charts';
import { ChartCard } from './ChartCard';
import { KpiCard } from './KpiCard';
import { TabError, TabSkeleton } from './TabStates';
import { IconArrowTrendDown, IconArrowTrendUp, IconChart, IconRefresh, IconRevenue } from './icons';
import { SERIES_PALETTE } from './helpers';

interface Props {
  params: SalesStatsParams;
}

export function RenewalsTab({ params }: Props) {
  const { t } = useTranslation();
  const { formatWithCurrency } = useCurrency();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['sales-stats', 'renewals', params],
    queryFn: () => salesStatsApi.getRenewals(params),
    staleTime: SALES_STATS.STALE_TIME,
  });

  if (isLoading) return <TabSkeleton />;
  if (isError || !data) return <TabError message={t('admin.salesStats.loadError')} />;

  const trend = data.change.trend;
  const changeAccent = trend === 'up' ? 'success' : trend === 'down' ? 'error' : 'neutral';
  const changeSign = data.change.percent > 0 ? '+' : '';
  const TrendIcon = trend === 'down' ? IconArrowTrendDown : IconArrowTrendUp;
  const trendTextClass =
    trend === 'up'
      ? 'text-success-400'
      : trend === 'down'
        ? 'text-error-400'
        : 'text-dark-300';

  const dailyData = data.daily.map((item) => ({ date: item.date, count: item.count }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={t('admin.salesStats.renewals.total')}
          value={data.total_renewals}
          icon={<IconRefresh className="h-5 w-5" />}
          accent="accent"
        />
        <KpiCard
          label={t('admin.salesStats.renewals.rate')}
          value={`${data.renewal_rate}%`}
          icon={<IconChart className="h-5 w-5" />}
          accent="warning"
        />
        <KpiCard
          label={t('admin.salesStats.renewals.revenue')}
          value={formatWithCurrency(data.total_revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          icon={<IconRevenue className="h-5 w-5" />}
          accent="success"
        />
        <KpiCard
          label={t('admin.salesStats.renewals.change', 'Изменение')}
          value={`${changeSign}${data.change.percent}%`}
          hint={t('admin.salesStats.renewals.vsPrevious', 'к прошлому периоду')}
          icon={<TrendIcon className="h-5 w-5" />}
          accent={changeAccent}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title={t('admin.salesStats.renewals.dailyChart')} className="lg:col-span-2">
          <AreaSeriesChart
            data={dailyData}
            series={[
              {
                key: 'count',
                name: t('admin.salesStats.renewals.renewals'),
                color: SERIES_PALETTE[0],
              },
            ]}
            valueFormatter={(value) => String(value)}
          />
        </ChartCard>

        <ChartCard title={t('admin.salesStats.renewals.comparison')}>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-accent-500/25 bg-accent-500/10 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-accent-300">
                {t('admin.salesStats.renewals.currentPeriod')}
              </div>
              <div className="mt-2 text-2xl font-bold text-dark-50">
                {data.current_period.count}
              </div>
              <div className="text-xs text-dark-400">
                {t('admin.salesStats.renewals.renewals')}
              </div>
              <div className="mt-2 text-sm font-semibold text-success-400">
                {formatWithCurrency(
                  data.current_period.revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR,
                )}
              </div>
            </div>

            <div className="rounded-xl border border-dark-700/60 bg-dark-900/40 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-dark-400">
                {t('admin.salesStats.renewals.previousPeriod')}
              </div>
              <div className="mt-2 text-2xl font-bold text-dark-200">
                {data.previous_period.count}
              </div>
              <div className="text-xs text-dark-500">
                {t('admin.salesStats.renewals.renewals')}
              </div>
              <div className="mt-2 text-sm font-semibold text-dark-300">
                {formatWithCurrency(
                  data.previous_period.revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR,
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-dark-700/60 bg-dark-900/40 px-3 py-2 text-xs">
            <span className="text-dark-400">
              {t('admin.salesStats.renewals.change', 'Изменение')}
            </span>
            <span className={`flex items-center gap-1 font-semibold ${trendTextClass}`}>
              <TrendIcon className="h-3.5 w-3.5" />
              {data.change.absolute >= 0 ? '+' : ''}
              {data.change.absolute} · {changeSign}
              {data.change.percent}%
            </span>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
