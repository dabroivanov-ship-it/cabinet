import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';

import type { SalesStatsParams } from '../api/adminSalesStats';
import { salesStatsApi } from '../api/adminSalesStats';
import { SALES_STATS } from '../constants/salesStats';
import { useCurrency } from '../hooks/useCurrency';
import { AdminBackButton } from '../components/admin/AdminBackButton';
import {
  AddonsTab,
  DepositsTab,
  KpiCard,
  PeriodSelector,
  RecentPaymentsSection,
  RenewalsTab,
  RoutersTab,
  SalesTab,
  TrialsTab,
  type SalesPeriodValue,
} from '../components/sales-stats';
import {
  IconChart,
  IconGift,
  IconRefresh,
  IconRevenue,
  IconRouter,
  IconSparkles,
  IconUsers,
  IconWallet,
} from '../components/sales-stats/icons';

type TabId = 'sales' | 'trials' | 'renewals' | 'addons' | 'routers' | 'deposits';

export default function AdminSalesStats() {
  const { t } = useTranslation();
  const { formatWithCurrency } = useCurrency();

  const [activeTab, setActiveTab] = useState<TabId>('sales');
  const [period, setPeriod] = useState<SalesPeriodValue>({
    days: SALES_STATS.DEFAULT_PERIOD,
  });

  const params: SalesStatsParams = useMemo(
    () => ({
      days: period.days,
      start_date: period.startDate,
      end_date: period.endDate,
    }),
    [period.days, period.startDate, period.endDate],
  );

  const isValidPeriod =
    period.days !== undefined || (!!period.startDate && !!period.endDate);

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
  } = useQuery({
    queryKey: ['sales-stats', 'summary', params],
    queryFn: () => salesStatsApi.getSummary(params),
    staleTime: SALES_STATS.STALE_TIME,
    enabled: isValidPeriod,
  });

  const money = (kopeks: number | undefined) =>
    formatWithCurrency((kopeks ?? 0) / SALES_STATS.KOPEKS_DIVISOR);

  const summaryValue = (value: string | number) => (summaryLoading ? '…' : value);

  const tabs: { id: TabId; label: string; icon: typeof IconChart }[] = [
    { id: 'sales', label: t('admin.salesStats.tabs.sales'), icon: IconChart },
    { id: 'trials', label: t('admin.salesStats.tabs.trials'), icon: IconSparkles },
    { id: 'renewals', label: t('admin.salesStats.tabs.renewals'), icon: IconRefresh },
    { id: 'addons', label: t('admin.salesStats.tabs.addons'), icon: IconGift },
    { id: 'routers', label: t('admin.salesStats.tabs.routers'), icon: IconRouter },
    { id: 'deposits', label: t('admin.salesStats.tabs.deposits'), icon: IconWallet },
  ];

  return (
    <div className="animate-fade-in space-y-5 overflow-hidden">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <AdminBackButton />
          <div className="flex items-center gap-3">
            <div className="hidden h-11 w-11 items-center justify-center rounded-2xl border border-accent-500/25 bg-accent-500/15 text-accent-300 sm:flex">
              <IconChart className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-dark-50 sm:text-2xl">
                {t('admin.salesStats.title')}
              </h1>
              <p className="text-sm text-dark-400">{t('admin.salesStats.subtitle')}</p>
            </div>
          </div>
        </div>
        <PeriodSelector value={period} onChange={setPeriod} />
      </div>

      {summaryError && (
        <div className="rounded-xl border border-error-500/30 bg-error-500/10 px-4 py-3 text-sm text-error-300">
          {t('admin.salesStats.loadError')}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          featured
          label={t('admin.salesStats.summary.revenue')}
          value={summaryValue(money(summary?.total_revenue_kopeks))}
          icon={<IconRevenue className="h-5 w-5" />}
          accent="success"
        />
        <KpiCard
          featured
          label={t('admin.salesStats.summary.activeSubs')}
          value={summaryValue(summary?.active_subscriptions ?? 0)}
          icon={<IconUsers className="h-5 w-5" />}
          accent="accent"
        />
        <KpiCard
          featured
          label={t('admin.salesStats.summary.conversion')}
          value={summaryValue(`${summary?.trial_to_paid_conversion ?? 0}%`)}
          icon={<IconSparkles className="h-5 w-5" />}
          accent="warning"
        />
        <KpiCard
          featured
          label={t('admin.salesStats.summary.renewals')}
          value={summaryValue(summary?.renewals_count ?? 0)}
          icon={<IconRefresh className="h-5 w-5" />}
          accent="accent"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label={t('admin.salesStats.summary.activeTrials')}
          value={summaryValue(summary?.active_trials ?? 0)}
        />
        <KpiCard
          label={t('admin.salesStats.summary.newTrials')}
          value={summaryValue(summary?.new_trials ?? 0)}
        />
        <KpiCard
          label={t('admin.salesStats.summary.addonRevenue')}
          value={summaryValue(money(summary?.addon_revenue_kopeks))}
        />
        <KpiCard
          label={t('admin.salesStats.summary.routerRevenue')}
          value={summaryValue(money(summary?.router_revenue_kopeks))}
        />
        <KpiCard
          label={t('admin.salesStats.summary.routerOrders')}
          value={summaryValue(summary?.router_orders_count ?? 0)}
        />
        <KpiCard
          label={t('admin.salesStats.summary.manualTopup')}
          value={summaryValue(money(summary?.manual_topup_kopeks))}
        />
      </div>

      <div
        className="scrollbar-hide flex gap-1.5 overflow-x-auto rounded-2xl border border-dark-700/60 bg-dark-800/30 p-1.5"
        role="tablist"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium transition-all sm:text-sm ${
                active
                  ? 'border-accent-500/30 bg-accent-500/20 text-accent-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'border-transparent text-dark-400 hover:bg-dark-700/40 hover:text-dark-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {isValidPeriod && (
        <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
          {activeTab === 'trials' && <TrialsTab params={params} />}
          {activeTab === 'sales' && <SalesTab params={params} />}
          {activeTab === 'renewals' && <RenewalsTab params={params} />}
          {activeTab === 'addons' && <AddonsTab params={params} />}
          {activeTab === 'routers' && <RoutersTab params={params} />}
          {activeTab === 'deposits' && <DepositsTab params={params} />}
        </div>
      )}

      <RecentPaymentsSection />
    </div>
  );
}
