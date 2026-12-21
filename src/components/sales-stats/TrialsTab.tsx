import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { SalesStatsParams } from '../../api/adminSalesStats';
import { salesStatsApi } from '../../api/adminSalesStats';
import { SALES_STATS } from '../../constants/salesStats';
import { AreaSeriesChart, DonutChart } from './Charts';
import { ChartCard } from './ChartCard';
import { KpiCard } from './KpiCard';
import { TabError, TabSkeleton } from './TabStates';
import { IconCalendar, IconChart, IconSparkles, IconUsers } from './icons';
import { providerColor, providerLabel, SERIES_PALETTE } from './helpers';

interface Props {
  params: SalesStatsParams;
}

export function TrialsTab({ params }: Props) {
  const { t } = useTranslation();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['sales-stats', 'trials', params],
    queryFn: () => salesStatsApi.getTrials(params),
    staleTime: SALES_STATS.STALE_TIME,
  });

  if (isLoading) return <TabSkeleton />;
  if (isError || !data) return <TabError message={t('admin.salesStats.loadError')} />;

  const dailyData = data.daily.map((item) => ({
    date: item.date,
    registrations: item.registrations,
    trials: item.trials,
  }));

  const providerData = data.by_provider.map((item, index) => ({
    name: providerLabel(item.provider),
    value: item.count,
    color: providerColor(item.provider, index),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={t('admin.salesStats.trials.totalRegistrations')}
          value={data.total_registrations}
          icon={<IconUsers className="h-5 w-5" />}
          accent="accent"
        />
        <KpiCard
          label={t('admin.salesStats.trials.total')}
          value={data.total_trials}
          icon={<IconSparkles className="h-5 w-5" />}
          accent="warning"
        />
        <KpiCard
          label={t('admin.salesStats.trials.conversion')}
          value={`${data.conversion_rate}%`}
          icon={<IconChart className="h-5 w-5" />}
          accent="success"
        />
        <KpiCard
          label={t('admin.salesStats.trials.avgDuration')}
          value={`${data.avg_trial_duration_days} ${t('admin.trafficUsage.days')}`}
          icon={<IconCalendar className="h-5 w-5" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title={t('admin.salesStats.trials.dailyChart')} className="lg:col-span-2">
          <AreaSeriesChart
            data={dailyData}
            series={[
              {
                key: 'registrations',
                name: t('admin.salesStats.trials.registrations'),
                color: SERIES_PALETTE[0],
              },
              {
                key: 'trials',
                name: t('admin.salesStats.trials.trialsIssued'),
                color: SERIES_PALETTE[1],
              },
            ]}
          />
        </ChartCard>

        <ChartCard title={t('admin.salesStats.trials.byProvider')}>
          <DonutChart
            data={providerData}
            centerLabel={t('admin.salesStats.trials.trialsIssued')}
          />
        </ChartCard>
      </div>
    </div>
  );
}
