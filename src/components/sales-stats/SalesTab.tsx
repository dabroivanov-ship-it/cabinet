import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { SalesStatsParams } from '../../api/adminSalesStats';
import { salesStatsApi } from '../../api/adminSalesStats';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';
import { AreaSeriesChart, DonutChart, HorizontalBarChart } from './Charts';
import { ChartCard } from './ChartCard';
import { KpiCard } from './KpiCard';
import { TabError, TabSkeleton } from './TabStates';
import { IconChart, IconRevenue, IconSparkles } from './icons';
import { pivotDailySeries, SERIES_PALETTE, type PivotResult } from './helpers';

interface Props {
  params: SalesStatsParams;
}

export function SalesTab({ params }: Props) {
  const { t } = useTranslation();
  const { formatWithCurrency } = useCurrency();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['sales-stats', 'sales', params],
    queryFn: () => salesStatsApi.getSales(params),
    staleTime: SALES_STATS.STALE_TIME,
  });

  const tariffSeries = useMemo<PivotResult>(() => {
    if (!data) return { data: [], series: [] };
    const rows = data.daily_by_tariff.map((item) => ({
      date: item.date,
      name: item.tariff_name,
      value: item.count,
    }));
    return pivotDailySeries(rows, 6, t('admin.salesStats.other', 'Другое'));
  }, [data, t]);

  if (isLoading) return <TabSkeleton />;
  if (isError || !data) return <TabError message={t('admin.salesStats.loadError')} />;

  const dailyData = data.daily.map((item) => ({
    date: item.date,
    revenue: item.revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR,
  }));

  const tariffBarData = data.by_tariff.map((item) => ({
    name: item.tariff_name,
    value: item.count,
  }));

  const periodData = data.by_period.map((item, index) => ({
    name: `${item.period_days} ${t('admin.trafficUsage.days')}`,
    value: item.count,
    color: SERIES_PALETTE[index % SERIES_PALETTE.length],
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard
          label={t('admin.salesStats.sales.totalSales')}
          value={data.total_sales}
          icon={<IconChart className="h-5 w-5" />}
          accent="accent"
        />
        <KpiCard
          label={t('admin.salesStats.sales.avgOrder')}
          value={formatWithCurrency(data.avg_order_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          icon={<IconRevenue className="h-5 w-5" />}
          accent="success"
        />
        <KpiCard
          label={t('admin.salesStats.sales.topTariff')}
          value={data.top_tariff_name || '—'}
          icon={<IconSparkles className="h-5 w-5" />}
          accent="warning"
        />
      </div>

      <ChartCard title={t('admin.salesStats.sales.dailyChart')}>
        <AreaSeriesChart
          data={dailyData}
          valueFormatter={formatWithCurrency}
          series={[
            {
              key: 'revenue',
              name: t('admin.salesStats.summary.revenue'),
              color: SERIES_PALETTE[1],
            },
          ]}
        />
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={t('admin.salesStats.sales.byTariff')}>
          <HorizontalBarChart data={tariffBarData} colored />
        </ChartCard>
        <ChartCard title={t('admin.salesStats.sales.byPeriod')}>
          <DonutChart data={periodData} centerLabel={t('admin.salesStats.sales.subscriptions')} />
        </ChartCard>
      </div>

      <ChartCard title={t('admin.salesStats.sales.dailyByTariff')}>
        <AreaSeriesChart
          data={tariffSeries.data}
          series={tariffSeries.series.map((item, index) => ({
            key: item.key,
            name: item.name,
            color: SERIES_PALETTE[index % SERIES_PALETTE.length],
          }))}
        />
      </ChartCard>
    </div>
  );
}
