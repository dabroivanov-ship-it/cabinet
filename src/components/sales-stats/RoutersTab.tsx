import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { SalesStatsParams } from '../../api/adminSalesStats';
import { salesStatsApi } from '../../api/adminSalesStats';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';
import { AreaSeriesChart, HorizontalBarChart } from './Charts';
import { ChartCard } from './ChartCard';
import { KpiCard } from './KpiCard';
import { TabError, TabSkeleton } from './TabStates';
import { IconRevenue, IconRouter, IconSparkles, IconWallet } from './icons';
import { SERIES_PALETTE } from './helpers';

interface Props {
  params: SalesStatsParams;
}

export function RoutersTab({ params }: Props) {
  const { t } = useTranslation();
  const { formatWithCurrency } = useCurrency();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['sales-stats', 'routers', params],
    queryFn: () => salesStatsApi.getRouters(params),
    staleTime: SALES_STATS.STALE_TIME,
  });

  if (isLoading) return <TabSkeleton />;
  if (isError || !data) return <TabError message={t('admin.salesStats.loadError')} />;

  const dailyData = data.daily.map((item) => ({
    date: item.date,
    revenue: item.revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR,
  }));

  const productData = data.by_product.map((item) => ({
    name: item.product_name,
    value: item.revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR,
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={t('admin.salesStats.routers.totalOrders')}
          value={data.total_orders}
          icon={<IconRouter className="h-5 w-5" />}
          accent="accent"
        />
        <KpiCard
          label={t('admin.salesStats.routers.revenue')}
          value={formatWithCurrency(data.total_revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          icon={<IconRevenue className="h-5 w-5" />}
          accent="success"
        />
        <KpiCard
          label={t('admin.salesStats.routers.avgOrder')}
          value={formatWithCurrency(data.avg_order_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          icon={<IconWallet className="h-5 w-5" />}
          accent="warning"
        />
        <KpiCard
          label={t('admin.salesStats.routers.topProduct')}
          value={data.top_product_name || '—'}
          icon={<IconSparkles className="h-5 w-5" />}
        />
      </div>

      <ChartCard title={t('admin.salesStats.routers.dailyChart')}>
        <AreaSeriesChart
          data={dailyData}
          valueFormatter={formatWithCurrency}
          series={[
            {
              key: 'revenue',
              name: t('admin.salesStats.routers.revenue'),
              color: SERIES_PALETTE[1],
            },
          ]}
        />
      </ChartCard>

      <ChartCard title={t('admin.salesStats.routers.byProduct')}>
        <HorizontalBarChart data={productData} valueFormatter={formatWithCurrency} colored />
      </ChartCard>
    </div>
  );
}
