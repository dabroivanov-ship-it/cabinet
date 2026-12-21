import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { SalesStatsParams } from '../../api/adminSalesStats';
import { salesStatsApi } from '../../api/adminSalesStats';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';
import { AreaSeriesChart, DonutChart } from './Charts';
import { ChartCard } from './ChartCard';
import { KpiCard } from './KpiCard';
import { TabError, TabSkeleton } from './TabStates';
import { IconChart, IconRevenue, IconWallet } from './icons';
import { methodLabel, pivotDailySeries, SERIES_PALETTE, type PivotResult } from './helpers';

interface Props {
  params: SalesStatsParams;
}

export function DepositsTab({ params }: Props) {
  const { t } = useTranslation();
  const { formatWithCurrency } = useCurrency();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['sales-stats', 'deposits', params],
    queryFn: () => salesStatsApi.getDeposits(params),
    staleTime: SALES_STATS.STALE_TIME,
  });

  const methodSeries = useMemo<PivotResult>(() => {
    if (!data) return { data: [], series: [] };
    const rows = data.daily_by_method.map((item) => ({
      date: item.date,
      name: methodLabel(item.method),
      value: item.amount_kopeks / SALES_STATS.KOPEKS_DIVISOR,
    }));
    return pivotDailySeries(rows, 5, t('admin.salesStats.other', 'Другое'));
  }, [data, t]);

  if (isLoading) return <TabSkeleton />;
  if (isError || !data) return <TabError message={t('admin.salesStats.loadError')} />;

  const dailyData = data.daily.map((item) => ({
    date: item.date,
    amount: item.amount_kopeks / SALES_STATS.KOPEKS_DIVISOR,
  }));

  const methodData = data.by_method.map((item, index) => ({
    name: methodLabel(item.method),
    value: item.amount_kopeks / SALES_STATS.KOPEKS_DIVISOR,
    color: SERIES_PALETTE[index % SERIES_PALETTE.length],
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard
          label={t('admin.salesStats.deposits.totalDeposits')}
          value={data.total_deposits}
          icon={<IconWallet className="h-5 w-5" />}
          accent="accent"
        />
        <KpiCard
          label={t('admin.salesStats.deposits.totalAmount')}
          value={formatWithCurrency(data.total_amount_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          icon={<IconRevenue className="h-5 w-5" />}
          accent="success"
        />
        <KpiCard
          label={t('admin.salesStats.deposits.avgDeposit')}
          value={formatWithCurrency(data.avg_deposit_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          icon={<IconChart className="h-5 w-5" />}
          accent="warning"
        />
      </div>

      <ChartCard title={t('admin.salesStats.deposits.dailyChart')}>
        <AreaSeriesChart
          data={dailyData}
          valueFormatter={formatWithCurrency}
          series={[
            {
              key: 'amount',
              name: t('admin.salesStats.deposits.revenue'),
              color: SERIES_PALETTE[1],
            },
          ]}
        />
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={t('admin.salesStats.deposits.byMethod')}>
          <DonutChart
            data={methodData}
            valueFormatter={formatWithCurrency}
            centerLabel={t('admin.salesStats.deposits.totalAmount')}
          />
        </ChartCard>

        <ChartCard title={t('admin.salesStats.deposits.dailyByMethod')}>
          <AreaSeriesChart
            data={methodSeries.data}
            valueFormatter={formatWithCurrency}
            series={methodSeries.series.map((item, index) => ({
              key: item.key,
              name: item.name,
              color: SERIES_PALETTE[index % SERIES_PALETTE.length],
            }))}
          />
        </ChartCard>
      </div>
    </div>
  );
}
