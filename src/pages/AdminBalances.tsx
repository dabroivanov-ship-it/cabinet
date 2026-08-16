import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  adminBalancesApi,
  type BalanceUser,
  type BalancesListResponse,
  type BalancesStats,
} from '../api/adminBalances';
import { useCurrency } from '../hooks/useCurrency';
import { usePlatform } from '../platform/hooks/usePlatform';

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

const SearchIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
    />
  </svg>
);

interface StatCardProps {
  label: string;
  value: string | number;
  color: 'blue' | 'green' | 'amber';
}

function StatCard({ label, value, color }: StatCardProps) {
  const colors: Record<string, string> = {
    blue: 'border-accent-500/30 bg-accent-500/20 text-accent-400',
    amber: 'border-amber-500/30 bg-amber-500/20 text-amber-400',
    green: 'border-green-500/30 bg-green-500/20 text-green-400',
  };

  return (
    <div className={`rounded-xl border p-4 text-left ${colors[color]}`}>
      <div className="text-2xl font-bold text-dark-50">{value}</div>
      <div className="text-sm opacity-80">{label}</div>
    </div>
  );
}

export default function AdminBalances() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { formatAmount, currencySymbol } = useCurrency();
  const { capabilities } = usePlatform();

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = {
    search: searchQuery || undefined,
  };

  const {
    data: list,
    isLoading,
    isError,
    refetch,
  } = useQuery<BalancesListResponse>({
    queryKey: ['admin-balances', queryParams, page],
    queryFn: () =>
      adminBalancesApi.listUsers({
        ...queryParams,
        page,
        per_page: 20,
      }),
  });

  const { data: stats } = useQuery<BalancesStats>({
    queryKey: ['admin-balances-stats', queryParams],
    queryFn: () => adminBalancesApi.getStats(queryParams),
  });

  const openUser = (user: BalanceUser) => {
    navigate(`/admin/users/${user.user_id}`);
  };

  return (
    <div className="min-h-screen bg-dark-950 pb-8">
      <div className="border-b border-dark-800/60 bg-dark-900/40">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
          {!capabilities.hasBackButton && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="rounded-lg p-2 hover:bg-dark-800"
              aria-label={t('common.back', 'Назад')}
            >
              <BackIcon />
            </button>
          )}
          <div>
            <h1 className="text-xl font-semibold text-dark-50">{t('admin.balances.title')}</h1>
            <p className="text-sm text-dark-400">{t('admin.balances.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-4 px-4 pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label={t('admin.balances.stats.usersWithBalance')}
            value={stats?.users_with_balance ?? 0}
            color="blue"
          />
          <StatCard
            label={t('admin.balances.stats.totalBalance')}
            value={`${formatAmount(stats?.total_balance_rubles ?? 0)} ${currencySymbol}`}
            color="green"
          />
          <StatCard
            label={t('admin.balances.stats.avgBalance')}
            value={`${formatAmount(stats?.avg_balance_rubles ?? 0)} ${currencySymbol}`}
            color="amber"
          />
        </div>

        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-dark-500">
            <SearchIcon />
          </div>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('admin.balances.searchPlaceholder')}
            className="w-full rounded-xl border border-dark-700/50 bg-dark-800/50 py-2.5 pl-10 pr-3 text-sm text-dark-100 placeholder:text-dark-500 focus:border-accent-500/40 focus:outline-none"
          />
        </div>

        {isLoading ? (
          <div className="rounded-xl border border-dark-700/40 bg-dark-800/30 p-8 text-center text-dark-400">
            {t('common.loading', 'Загрузка...')}
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-error-500/30 bg-error-500/10 p-6 text-center">
            <p className="mb-3 text-error-300">{t('admin.balances.loadError')}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-dark-700 px-4 py-2 text-sm text-dark-100 hover:bg-dark-600"
            >
              {t('common.retry', 'Повторить')}
            </button>
          </div>
        ) : !list?.items.length ? (
          <div className="rounded-xl border border-dark-700/40 bg-dark-800/30 p-8 text-center text-dark-400">
            {t('admin.balances.empty')}
          </div>
        ) : (
          <div className="space-y-3">
            {list.items.map((user) => (
              <button
                key={user.user_id}
                type="button"
                onClick={() => openUser(user)}
                className="flex w-full flex-col gap-2 rounded-xl border border-dark-700/40 bg-dark-800/40 p-4 text-left transition hover:border-dark-600 hover:bg-dark-800/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="truncate text-base font-medium text-dark-50">
                    {user.full_name || t('admin.balances.noName')}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-dark-400">
                    <span>ID {user.user_id}</span>
                    {user.telegram_id != null && <span>TG {user.telegram_id}</span>}
                    {user.username && <span>@{user.username}</span>}
                    {user.email && <span className="truncate">{user.email}</span>}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-lg font-semibold text-green-400">
                    {formatAmount(user.balance_rubles)} {currencySymbol}
                  </div>
                  <div className="text-xs text-dark-500">{user.status}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {list && list.pages > 1 && (
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg bg-dark-800 px-4 py-2 text-sm text-dark-100 disabled:opacity-40"
            >
              {t('common.prev', 'Назад')}
            </button>
            <div className="text-sm text-dark-400">
              {t('common.pageOf', {
                page: list.page,
                pages: list.pages,
                defaultValue: `${list.page} / ${list.pages}`,
              })}
            </div>
            <button
              type="button"
              disabled={page >= list.pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg bg-dark-800 px-4 py-2 text-sm text-dark-100 disabled:opacity-40"
            >
              {t('common.next', 'Далее')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
