import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  statsApi,
  type DashboardStats,
  type SystemInfo,
  type TopReferrersResponse,
  type TopCampaignsResponse,
} from '../api/admin';
import { useCurrency } from '../hooks/useCurrency';
import { usePlatform } from '../platform/hooks/usePlatform';

// Icons - styled like main navigation

const BackIcon = () => (
  <svg
    className="h-5 w-5 text-dark-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
  </svg>
);

const WalletIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3"
    />
  </svg>
);

const ChartBarIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
    />
  </svg>
);

const SparklesIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z"
    />
  </svg>
);

const TagIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z"
    />
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
  </svg>
);

const RefreshIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
    />
  </svg>
);

const UsersIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
    />
  </svg>
);

const MegaphoneIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46"
    />
  </svg>
);

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'accent' | 'success' | 'warning' | 'error' | 'info';
  trend?: {
    value: number;
    label: string;
  };
}

function StatCard({ title, value, subtitle, icon, color, trend }: StatCardProps) {
  const colorClasses = {
    accent: 'bg-accent-500/20 text-accent-400',
    success: 'bg-success-500/20 text-success-400',
    warning: 'bg-warning-500/20 text-warning-400',
    error: 'bg-error-500/20 text-error-400',
    info: 'bg-info-500/20 text-info-400',
  };

  return (
    <div className="rounded-xl border border-dark-700 bg-dark-800/50 p-5 backdrop-blur transition-colors hover:border-dark-600">
      <div className="mb-3 flex items-start justify-between">
        <div className={`rounded-lg p-2.5 ${colorClasses[color]}`}>{icon}</div>
        {trend && (
          <div
            className={`rounded-full px-2 py-1 text-xs ${trend.value >= 0 ? 'bg-success-500/20 text-success-400' : 'bg-error-500/20 text-error-400'}`}
          >
            {trend.value >= 0 ? '+' : ''}
            {trend.value}% {trend.label}
          </div>
        )}
      </div>
      <div className="mb-1 text-2xl font-bold text-dark-100">{value}</div>
      <div className="text-sm text-dark-400">{title}</div>
      {subtitle && <div className="mt-1 text-xs text-dark-500">{subtitle}</div>}
    </div>
  );
}

function formatBytes(bytes: number): string {
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  return `${Math.round(bytes / 1024 ** 2)} MB`;
}

function LoadMeter({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const tone = clamped >= 90 ? 'bg-error-400' : clamped >= 75 ? 'bg-warning-400' : 'bg-success-400';
  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-dark-700/50">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

function RevenueChart({ data }: { data: { date: string; amount_rubles: number }[] }) {
  const { t } = useTranslation();
  const { formatAmount, currencySymbol } = useCurrency();

  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-dark-500">
        {t('common.noData')}
      </div>
    );
  }

  const last7Days = data.slice(-7);
  const maxValue = Math.max(...last7Days.map((d) => d.amount_rubles), 1);

  return (
    <div className="space-y-3">
      {last7Days.map((item) => {
        const percentage = (item.amount_rubles / maxValue) * 100;
        const date = new Date(item.date);
        const dayName = date.toLocaleDateString('ru-RU', { weekday: 'short' });
        const dayNum = date.getDate();

        return (
          <div key={item.date} className="group">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-medium capitalize text-dark-300">
                {dayName}, {dayNum}
              </span>
              <span className="text-sm font-semibold text-dark-100">
                {formatAmount(item.amount_rubles)} {currencySymbol}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-dark-700/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent-600 to-accent-400 transition-all duration-500 ease-out group-hover:from-accent-500 group-hover:to-accent-300"
                style={{ width: `${Math.max(percentage, 2)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { formatAmount, currencySymbol } = useCurrency();
  const { capabilities } = usePlatform();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Extended stats
  const [referrers, setReferrers] = useState<TopReferrersResponse | null>(null);
  const [campaigns, setCampaigns] = useState<TopCampaignsResponse | null>(null);
  const [referrersTab, setReferrersTab] = useState<'earnings' | 'invited'>('earnings');
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await statsApi.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(t('adminDashboard.loadError'));
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  }, [t]);

  const fetchExtendedStats = useCallback(async () => {
    try {
      const [referrersData, campaignsData, sysInfoData] = await Promise.all([
        statsApi.getTopReferrers(10),
        statsApi.getTopCampaigns(10),
        statsApi.getSystemInfo(),
      ]);
      setReferrers(referrersData);
      setCampaigns(campaignsData);
      setSystemInfo(sysInfoData);
    } catch (err) {
      console.error('Failed to load extended stats:', err);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchExtendedStats();
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      fetchStats();
      fetchExtendedStats();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchStats, fetchExtendedStats]);

  if (loading && !stats) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4">
        <div className="text-error-400">{error}</div>
        <button onClick={fetchStats} className="btn-primary">
          {t('common.loading')}
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Show back button only on web, not in Telegram Mini App */}
          {!capabilities.hasBackButton && (
            <button
              onClick={() => navigate('/admin')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
            >
              <BackIcon />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold text-dark-100">{t('adminDashboard.title')}</h1>
            <p className="text-dark-400">{t('adminDashboard.subtitle')}</p>
          </div>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-dark-800 px-4 py-2 text-dark-300 transition-colors hover:bg-dark-700 hover:text-dark-100 disabled:opacity-50"
        >
          <RefreshIcon />
          {t('adminDashboard.refresh')}
        </button>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          title={t('adminDashboard.stats.totalUsers')}
          value={systemInfo?.users_total ?? 0}
          icon={<UsersIcon />}
          color="success"
        />
        <StatCard
          title={t('adminDashboard.stats.activeSubscriptions')}
          value={stats?.subscriptions.active || 0}
          subtitle={`${t('adminDashboard.stats.total')}: ${stats?.subscriptions.total || 0}`}
          icon={<SparklesIcon />}
          color="accent"
        />
        <StatCard
          title={t('adminDashboard.stats.incomeToday')}
          value={`${formatAmount(stats?.financial.income_today_rubles || 0)} ${currencySymbol}`}
          icon={<WalletIcon />}
          color="warning"
        />
        <StatCard
          title={t('adminDashboard.stats.incomeMonth')}
          value={`${formatAmount(stats?.financial.income_month_rubles || 0)} ${currencySymbol}`}
          icon={<ChartBarIcon />}
          color="info"
        />
      </div>

      {/* Revenue and Subscriptions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Revenue Chart */}
        <div className="rounded-xl border border-dark-700 bg-dark-800/30 p-5 backdrop-blur">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-lg bg-warning-500/20 p-2.5 text-warning-400">
              <ChartBarIcon />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-dark-100">
                {t('adminDashboard.revenue.title')}
              </h2>
              <p className="text-sm text-dark-400">{t('adminDashboard.revenue.last7Days')}</p>
            </div>
          </div>
          <RevenueChart data={stats?.revenue_chart || []} />
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-dark-700 pt-4 sm:grid-cols-3">
            <div>
              <div className="mb-1 text-xs text-dark-500">
                {t('adminDashboard.stats.incomeTotal')}
              </div>
              <div className="text-xl font-bold text-dark-100">
                {formatAmount(stats?.financial.income_total_rubles || 0)} {currencySymbol}
              </div>
            </div>
            <div>
              <div className="mb-1 text-xs text-dark-500">
                {t('adminDashboard.stats.subscriptionIncome')}
              </div>
              <div className="text-xl font-bold text-accent-400">
                {formatAmount(stats?.financial.subscription_income_rubles || 0)} {currencySymbol}
              </div>
            </div>
            <div>
              <div className="mb-1 text-xs text-dark-500">
                {t('adminDashboard.stats.routerIncome')}
              </div>
              <div className="text-xl font-bold text-warning-400">
                {formatAmount(stats?.financial.router_income_rubles || 0)} {currencySymbol}
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Stats */}
        <div className="rounded-xl border border-dark-700 bg-dark-800/30 p-5 backdrop-blur">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-lg bg-accent-500/20 p-2.5 text-accent-400">
              <SparklesIcon />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-dark-100">
                {t('adminDashboard.subscriptions.title')}
              </h2>
              <p className="text-sm text-dark-400">{t('adminDashboard.subscriptions.subtitle')}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-dark-900/50 p-4">
                <div className="mb-1 text-xs text-dark-500">
                  {t('adminDashboard.subscriptions.active')}
                </div>
                <div className="text-2xl font-bold text-success-400">
                  {stats?.subscriptions.active || 0}
                </div>
              </div>
              <div className="rounded-lg bg-dark-900/50 p-4">
                <div className="mb-1 text-xs text-dark-500">
                  {t('adminDashboard.subscriptions.trial')}
                </div>
                <div className="text-2xl font-bold text-warning-400">
                  {stats?.subscriptions.trial || 0}
                </div>
              </div>
              <div className="rounded-lg bg-dark-900/50 p-4">
                <div className="mb-1 text-xs text-dark-500">
                  {t('adminDashboard.subscriptions.paid')}
                </div>
                <div className="text-2xl font-bold text-accent-400">
                  {stats?.subscriptions.paid || 0}
                </div>
              </div>
              <div className="rounded-lg bg-dark-900/50 p-4">
                <div className="mb-1 text-xs text-dark-500">
                  {t('adminDashboard.subscriptions.expired')}
                </div>
                <div className="text-2xl font-bold text-error-400">
                  {stats?.subscriptions.expired || 0}
                </div>
              </div>
            </div>

            {(stats?.subscriptions.total || 0) > 0 && (
              <div>
                <div className="mb-1 flex justify-between text-xs text-dark-500">
                  <span>{t('adminDashboard.subscriptions.active')}</span>
                  <span>
                    {Math.round(
                      ((stats?.subscriptions.active || 0) / (stats?.subscriptions.total || 1)) * 100,
                    )}
                    %
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-dark-700/50">
                  <div
                    className="h-full rounded-full bg-success-400"
                    style={{
                      width: `${Math.min(
                        100,
                        ((stats?.subscriptions.active || 0) / (stats?.subscriptions.total || 1)) * 100,
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="border-t border-dark-700 pt-4">
              <div className="mb-3 text-sm font-medium text-dark-300">
                {t('adminDashboard.subscriptions.newSubscriptions')}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center">
                  <div className="text-xl font-bold text-dark-100">
                    {stats?.subscriptions.purchased_today || 0}
                  </div>
                  <div className="text-xs text-dark-500">
                    {t('adminDashboard.subscriptions.today')}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-dark-100">
                    {stats?.subscriptions.purchased_week || 0}
                  </div>
                  <div className="text-xs text-dark-500">
                    {t('adminDashboard.subscriptions.week')}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-dark-100">
                    {stats?.subscriptions.purchased_month || 0}
                  </div>
                  <div className="text-xs text-dark-500">
                    {t('adminDashboard.subscriptions.month')}
                  </div>
                </div>
              </div>
            </div>

            {stats?.subscriptions.trial_to_paid_conversion !== undefined && (
              <div className="rounded-lg border border-accent-500/20 bg-accent-500/10 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-dark-300">
                    {t('adminDashboard.subscriptions.conversion')}
                  </span>
                  <span className="text-lg font-bold text-accent-400">
                    {stats.subscriptions.trial_to_paid_conversion.toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-dark-700 bg-dark-800/30 p-5 backdrop-blur">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-dark-100">{t('adminDashboard.host.title')}</h2>
          <p className="text-sm text-dark-400">{t('adminDashboard.host.subtitle')}</p>
        </div>
        {systemInfo?.host ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-dark-900/50 p-4">
              <div className="text-xs text-dark-500">{t('adminDashboard.host.cpu')}</div>
              <div className="mt-1 text-2xl font-bold text-dark-100">
                {systemInfo.host.cpu_percent === null ? '—' : `${systemInfo.host.cpu_percent}%`}
              </div>
              {systemInfo.host.cpu_count ? (
                <div className="mt-1 text-xs text-dark-500">
                  {t('adminDashboard.host.cores', { count: systemInfo.host.cpu_count })}
                </div>
              ) : null}
              {systemInfo.host.cpu_percent !== null && <LoadMeter percent={systemInfo.host.cpu_percent} />}
            </div>
            <div className="rounded-lg bg-dark-900/50 p-4">
              <div className="text-xs text-dark-500">{t('adminDashboard.host.memory')}</div>
              <div className="mt-1 text-2xl font-bold text-dark-100">
                {systemInfo.host.memory_percent === null ? '—' : `${systemInfo.host.memory_percent}%`}
              </div>
              {systemInfo.host.memory_used_bytes !== null && systemInfo.host.memory_total_bytes !== null && (
                <div className="mt-1 text-xs text-dark-500">
                  {formatBytes(systemInfo.host.memory_used_bytes)} /{' '}
                  {formatBytes(systemInfo.host.memory_total_bytes)}
                </div>
              )}
              {systemInfo.host.memory_percent !== null && <LoadMeter percent={systemInfo.host.memory_percent} />}
            </div>
            <div className="rounded-lg bg-dark-900/50 p-4">
              <div className="text-xs text-dark-500">{t('adminDashboard.host.load')}</div>
              <div className="mt-1 text-2xl font-bold text-dark-100">
                {systemInfo.host.load_1 === null ? '—' : systemInfo.host.load_1.toFixed(2)}
              </div>
              <div className="mt-1 text-xs text-dark-500">
                {t('adminDashboard.host.loadWindow', {
                  five: systemInfo.host.load_5 === null ? '—' : systemInfo.host.load_5.toFixed(2),
                  fifteen: systemInfo.host.load_15 === null ? '—' : systemInfo.host.load_15.toFixed(2),
                })}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-dark-500">{t('adminDashboard.host.unavailable')}</p>
        )}
      </div>

      {/* Tariff Stats */}
      {stats?.tariff_stats && stats.tariff_stats.tariffs.length > 0 && (
        <div className="rounded-xl border border-dark-700 bg-dark-800/30 p-5 backdrop-blur">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-lg bg-success-500/20 p-2.5 text-success-400">
              <TagIcon />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-dark-100">
                {t('adminDashboard.tariffs.title')}
              </h2>
              <p className="text-sm text-dark-400">{t('adminDashboard.tariffs.subtitle')}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="px-2 py-3 text-left text-xs font-medium text-dark-500">
                    {t('adminDashboard.tariffs.tariffName')}
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-medium text-dark-500">
                    {t('adminDashboard.tariffs.activeSubscriptions')}
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-medium text-dark-500">
                    {t('adminDashboard.tariffs.trialSubscriptions')}
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-medium text-dark-500">
                    {t('adminDashboard.tariffs.purchasedToday')}
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-medium text-dark-500">
                    {t('adminDashboard.tariffs.purchasedWeek')}
                  </th>
                  <th className="px-2 py-3 text-center text-xs font-medium text-dark-500">
                    {t('adminDashboard.tariffs.purchasedMonth')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.tariff_stats.tariffs.map((tariff) => (
                  <tr
                    key={tariff.tariff_id}
                    className="border-b border-dark-700/50 transition-colors hover:bg-dark-800/50"
                  >
                    <td className="px-2 py-3">
                      <span className="font-medium text-dark-100">{tariff.tariff_name}</span>
                    </td>
                    <td className="px-2 py-3 text-center">
                      <span className="font-semibold text-success-400">
                        {tariff.active_subscriptions}
                      </span>
                    </td>
                    <td className="px-2 py-3 text-center">
                      <span className="font-semibold text-warning-400">
                        {tariff.trial_subscriptions}
                      </span>
                    </td>
                    <td className="px-2 py-3 text-center">
                      <span className="text-dark-200">{tariff.purchased_today}</span>
                    </td>
                    <td className="px-2 py-3 text-center">
                      <span className="text-dark-200">{tariff.purchased_week}</span>
                    </td>
                    <td className="px-2 py-3 text-center">
                      <span className="text-dark-200">{tariff.purchased_month}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Extended Stats Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Referrers */}
        {referrers && (referrers.by_earnings.length > 0 || referrers.by_invited.length > 0) && (
          <div className="rounded-xl border border-dark-700 bg-dark-800/30 p-4 backdrop-blur sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="rounded-lg bg-accent-500/20 p-2 text-accent-400 sm:p-2.5">
                  <UsersIcon />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-dark-100 sm:text-lg">
                    {t('adminDashboard.topReferrers.title')}
                  </h2>
                  <p className="text-xs text-dark-400 sm:text-sm">
                    {referrers.total_referrers}{' '}
                    {t('adminDashboard.topReferrers.stats', { count: referrers.total_referrals })}
                  </p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="mb-4 flex gap-2">
              <button
                onClick={() => setReferrersTab('earnings')}
                className={`rounded-lg px-2 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                  referrersTab === 'earnings'
                    ? 'bg-accent-500/20 text-accent-400'
                    : 'bg-dark-700/50 text-dark-400 hover:text-dark-200'
                }`}
              >
                {t('adminDashboard.topReferrers.byEarnings')}
              </button>
              <button
                onClick={() => setReferrersTab('invited')}
                className={`rounded-lg px-2 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                  referrersTab === 'invited'
                    ? 'bg-accent-500/20 text-accent-400'
                    : 'bg-dark-700/50 text-dark-400 hover:text-dark-200'
                }`}
              >
                {t('adminDashboard.topReferrers.byInvited')}
              </button>
            </div>

            <div className="space-y-2">
              {(referrersTab === 'earnings' ? referrers.by_earnings : referrers.by_invited)
                .slice(0, 5)
                .map((ref, idx) => (
                  <div
                    key={ref.user_id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-dark-900/50 p-2 transition-colors hover:bg-dark-800/50 sm:p-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                      <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-dark-700 text-[10px] font-bold text-dark-300 sm:h-6 sm:w-6 sm:text-xs">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-dark-100 sm:text-sm">
                          {ref.display_name}
                        </div>
                        {ref.username && (
                          <div className="truncate text-[10px] text-dark-500 sm:text-xs">
                            @{ref.username}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      {referrersTab === 'earnings' ? (
                        <>
                          <div className="text-xs font-semibold text-success-400 sm:text-sm">
                            {formatAmount(ref.earnings_total_kopeks / 100)} {currencySymbol}
                          </div>
                          <div className="text-[10px] text-dark-500 sm:text-xs">
                            {ref.invited_count} {t('adminDashboard.topReferrers.invites')}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-xs font-semibold text-accent-400 sm:text-sm">
                            {ref.invited_count} {t('adminDashboard.topReferrers.people')}
                          </div>
                          <div className="text-[10px] text-dark-500 sm:text-xs">
                            {formatAmount(ref.earnings_total_kopeks / 100)} {currencySymbol}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
            </div>

            {/* Period Stats */}
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-dark-700 pt-4 sm:gap-3">
              <div className="text-center">
                <div className="mb-1 text-[10px] text-dark-500 sm:text-xs">
                  {t('adminDashboard.period.today')}
                </div>
                <div className="truncate text-xs font-semibold text-dark-200 sm:text-base">
                  {formatAmount(
                    (referrersTab === 'earnings'
                      ? referrers.by_earnings
                      : referrers.by_invited
                    ).reduce((sum, r) => sum + r.earnings_today_kopeks, 0) / 100,
                  )}{' '}
                  {currencySymbol}
                </div>
              </div>
              <div className="text-center">
                <div className="mb-1 text-[10px] text-dark-500 sm:text-xs">
                  {t('adminDashboard.period.week')}
                </div>
                <div className="truncate text-xs font-semibold text-dark-200 sm:text-base">
                  {formatAmount(
                    (referrersTab === 'earnings'
                      ? referrers.by_earnings
                      : referrers.by_invited
                    ).reduce((sum, r) => sum + r.earnings_week_kopeks, 0) / 100,
                  )}{' '}
                  {currencySymbol}
                </div>
              </div>
              <div className="text-center">
                <div className="mb-1 text-[10px] text-dark-500 sm:text-xs">
                  {t('adminDashboard.period.month')}
                </div>
                <div className="truncate text-xs font-semibold text-dark-200 sm:text-base">
                  {formatAmount(
                    (referrersTab === 'earnings'
                      ? referrers.by_earnings
                      : referrers.by_invited
                    ).reduce((sum, r) => sum + r.earnings_month_kopeks, 0) / 100,
                  )}{' '}
                  {currencySymbol}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top Campaigns */}
        {campaigns && campaigns.campaigns.length > 0 && (
          <div className="rounded-xl border border-dark-700 bg-dark-800/30 p-4 backdrop-blur sm:p-5">
            <div className="mb-4 flex items-center gap-2 sm:gap-3">
              <div className="rounded-lg bg-warning-500/20 p-2 text-warning-400 sm:p-2.5">
                <MegaphoneIcon />
              </div>
              <div>
                <h2 className="text-base font-semibold text-dark-100 sm:text-lg">
                  {t('adminDashboard.topCampaigns.title')}
                </h2>
                <p className="text-xs text-dark-400 sm:text-sm">
                  {campaigns.total_campaigns}{' '}
                  {t('adminDashboard.topCampaigns.stats', { count: campaigns.total_registrations })}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {campaigns.campaigns.slice(0, 5).map((campaign, idx) => (
                <div
                  key={campaign.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-dark-900/50 p-2 transition-colors hover:bg-dark-800/50 sm:p-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-dark-700 text-[10px] font-bold text-dark-300 sm:h-6 sm:w-6 sm:text-xs">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-dark-100 sm:text-sm">
                        {campaign.name}
                      </div>
                      <div className="truncate text-[10px] text-dark-500 sm:text-xs">
                        ?start={campaign.start_parameter}
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <div className="text-xs font-semibold text-warning-400 sm:text-sm">
                      {formatAmount(campaign.total_revenue_kopeks / 100)} {currencySymbol}
                    </div>
                    <div className="text-[10px] text-dark-500 sm:text-xs">
                      {campaign.registrations} · {campaign.conversion_rate.toFixed(0)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-dark-700 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-dark-400 sm:text-sm">
                  {t('adminDashboard.topCampaigns.total')}
                </span>
                <span className="text-sm font-bold text-warning-400 sm:text-base">
                  {formatAmount(campaigns.total_revenue_kopeks / 100)} {currencySymbol}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* System Info */}
      {systemInfo && (
        <div className="rounded-xl border border-dark-700 bg-dark-800 p-4">
          <h3 className="mb-3 text-sm font-semibold text-dark-300">
            {t('adminDashboard.systemInfo.title')}
          </h3>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="text-dark-500">{t('adminDashboard.systemInfo.uptime')}: </span>
              <span className="font-medium text-dark-200">
                {(() => {
                  const s = systemInfo.uptime_seconds;
                  const d = Math.floor(s / 86400);
                  const h = Math.floor((s % 86400) / 3600);
                  const m = Math.floor((s % 3600) / 60);
                  return [d > 0 && `${d}d`, h > 0 && `${h}h`, `${m}m`].filter(Boolean).join(' ');
                })()}
              </span>
            </div>
            <div>
              <span className="text-dark-500">{t('adminDashboard.systemInfo.users')}: </span>
              <span className="font-medium text-dark-200">{systemInfo.users_total}</span>
            </div>
            <div>
              <span className="text-dark-500">{t('adminDashboard.systemInfo.activeSubs')}: </span>
              <span className="font-medium text-dark-200">{systemInfo.subscriptions_active}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
