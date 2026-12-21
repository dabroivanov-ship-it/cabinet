import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { SalesStatsParams } from '../../api/adminSalesStats';
import { salesStatsApi } from '../../api/adminSalesStats';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';
import { AreaSeriesChart, BarLineChart, HorizontalBarChart } from './Charts';
import { ChartCard } from './ChartCard';
import { KpiCard } from './KpiCard';
import { TabError, TabSkeleton } from './TabStates';
import { IconChart, IconGift, IconRevenue, IconUsers } from './icons';
import { SERIES_PALETTE } from './helpers';

interface Props {
  params: SalesStatsParams;
}

export function AddonsTab({ params }: Props) {
  const { t } = useTranslation();
  const { formatWithCurrency } = useCurrency();
  const gbUnit = t('admin.salesStats.gbUnit', 'ГБ');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['sales-stats', 'addons', params],
    queryFn: () => salesStatsApi.getAddons(params),
    staleTime: SALES_STATS.STALE_TIME,
  });

  if (isLoading) return <TabSkeleton />;
  if (isError || !data) return <TabError message={t('admin.salesStats.loadError')} />;

  const dailyData = data.daily.map((item) => ({
    date: item.date,
    count: item.count,
    total_gb: item.total_gb,
  }));

  const packageData = data.by_package.map((item) => ({
    name: `${item.traffic_gb} ${gbUnit}`,
    value: item.count,
  }));

  const deviceDailyData = data.daily_devices.map((item) => ({
    date: item.date,
    count: item.count,
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={t('admin.salesStats.addons.totalPurchases')}
          value={data.total_purchases}
          icon={<IconGift className="h-5 w-5" />}
          accent="accent"
        />
        <KpiCard
          label={t('admin.salesStats.addons.totalGb')}
          value={`${data.total_gb_purchased} ${gbUnit}`}
          icon={<IconChart className="h-5 w-5" />}
          accent="warning"
        />
        <KpiCard
          label={t('admin.salesStats.addons.revenue')}
          value={formatWithCurrency(data.addon_revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR)}
          icon={<IconRevenue className="h-5 w-5" />}
          accent="success"
        />
        <KpiCard
          label={t('admin.salesStats.addons.devicePurchases')}
          value={data.device_purchases}
          hint={`${t('admin.salesStats.addons.deviceRevenue')}: ${formatWithCurrency(
            data.device_revenue_kopeks / SALES_STATS.KOPEKS_DIVISOR,
          )}`}
          icon={<IconUsers className="h-5 w-5" />}
        />
      </div>

      <ChartCard title={t('admin.salesStats.addons.dailyChart')}>
        <BarLineChart
          data={dailyData}
          bar={{
            key: 'count',
            name: t('admin.salesStats.addons.purchases'),
            color: SERIES_PALETTE[0],
            formatter: (value) => String(value),
          }}
          line={{
            key: 'total_gb',
            name: t('admin.salesStats.addons.trafficPurchases'),
            color: SERIES_PALETTE[1],
            formatter: (value) => `${value} ${gbUnit}`,
          }}
        />
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={t('admin.salesStats.addons.byPackage')}>
          <HorizontalBarChart data={packageData} colored />
        </ChartCard>
        <ChartCard title={t('admin.salesStats.addons.devicePurchasesDaily')}>
          <AreaSeriesChart
            data={deviceDailyData}
            series={[
              {
                key: 'count',
                name: t('admin.salesStats.addons.devicePurchases'),
                color: SERIES_PALETTE[4],
              },
            ]}
            valueFormatter={(value) => String(value)}
          />
        </ChartCard>
      </div>
    </div>
  );
}
