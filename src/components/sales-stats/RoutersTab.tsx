import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { SalesStatsParams } from '../../api/adminSalesStats';
import { salesStatsApi } from '../../api/adminSalesStats';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';
import { StatCard } from '../stats';

import { SimpleAreaChart } from './SimpleAreaChart';
import { SimpleBarChart } from './SimpleBarChart';

interface RoutersTabProps {
  params: SalesStatsParams;
}

export function RoutersTab({ params }: RoutersTabProps) {
  const { t } = useTranslation();
  const { formatWithCurrency } = useCurrency();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['sales-stats', 'routers', params],
    queryFn: () => salesStatsApi.getRouters(params),
    staleTime: SALES_STATS.STALE_TIME,
  });

  const productBarData = useMemo(
    () =>
      data?.by_product.map((item) => ({
        name: item.product_name,
        value: item.count,
      })) ?? [],
    [data?.by_product],
  );

  const dailyData = useMemo(
    () =>
      data?.daily.map((item) => ({
        date: item.date,
        value: item.revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR,
      })) ?? [],
    [data?.daily],
  );

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-24 rounded-xl bg-dark-800/30" />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return <div className="py-8 text-center text-red-400">{t('admin.salesStats.loadError')}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('admin.salesStats.routers.totalOrders')} value={data.total_orders} />
        <StatCard
          label={t('admin.salesStats.routers.revenue')}
          value={formatWithCurrency(data.total_revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          valueClassName="text-success-400"
        />
        <StatCard
          label={t('admin.salesStats.routers.avgOrder')}
          value={formatWithCurrency(data.avg_order_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          valueClassName="text-accent-400"
        />
        <StatCard label={t('admin.salesStats.routers.topProduct')} value={data.top_product_name} />
      </div>

      <SimpleBarChart data={productBarData} title={t('admin.salesStats.routers.byProduct')} />

      <SimpleAreaChart
        data={dailyData}
        title={t('admin.salesStats.routers.dailyChart')}
        chartId="routers-daily"
        valueLabel={t('admin.salesStats.routers.revenue')}
      />
    </div>
  );
}
