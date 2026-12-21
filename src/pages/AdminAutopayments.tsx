import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import {
  adminAutopaymentsApi,
  type AutopaymentSavedCard,
  type AutopaymentUser,
  type AutopaymentsListResponse,
  type AutopaymentsStats,
} from '../api/adminAutopayments';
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

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function methodLabel(type: string, translate: (key: string) => string): string {
  return translate(`admin.autopayments.methods.${type}`);
}

function cardTitle(card: AutopaymentSavedCard, translate: (key: string) => string): string {
  if (card.title) return card.title;
  if (card.card_last4) {
    return `${card.card_type || methodLabel(card.method_type, translate)} *${card.card_last4}`;
  }
  return methodLabel(card.method_type, translate);
}

function apiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

interface StatCardProps {
  label: string;
  value: number;
  color: 'blue' | 'green' | 'amber';
  isActive?: boolean;
  onClick?: () => void;
}

function StatCard({ label, value, color, isActive, onClick }: StatCardProps) {
  const colors: Record<string, string> = {
    blue: 'border-accent-500/30 bg-accent-500/20 text-accent-400',
    amber: 'border-amber-500/30 bg-amber-500/20 text-amber-400',
    green: 'border-green-500/30 bg-green-500/20 text-green-400',
  };

  const className = `rounded-xl border p-4 text-left transition-all ${
    isActive
      ? colors[color]
      : 'border-dark-700/50 bg-dark-800/50 text-dark-300 hover:border-dark-600'
  }`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        <div className={`text-2xl font-bold ${isActive ? '' : 'text-dark-50'}`}>{value}</div>
        <div className="text-sm opacity-80">{label}</div>
      </button>
    );
  }

  return (
    <div className={className}>
      <div className="text-2xl font-bold text-dark-50">{value}</div>
      <div className="text-sm opacity-80">{label}</div>
    </div>
  );
}

export default function AdminAutopayments() {
  const { t } = useTranslation();
  const translate = (key: string) => t(key);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { formatAmount, currencySymbol } = useCurrency();
  const { capabilities } = usePlatform();

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [methodType, setMethodType] = useState('');
  const [autopayOnly, setAutopayOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [busyCardId, setBusyCardId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [methodType, autopayOnly]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const queryParams = {
    search: searchQuery || undefined,
    method_type: methodType || undefined,
    autopay_only: autopayOnly || undefined,
  };

  const invalidateAutopayments = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-autopayments'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-autopayments-stats'] });
  };

  const {
    data: list,
    isLoading,
    isError,
    refetch,
  } = useQuery<AutopaymentsListResponse>({
    queryKey: ['admin-autopayments', queryParams, page],
    queryFn: () =>
      adminAutopaymentsApi.listUsers({
        ...queryParams,
        page,
        per_page: 20,
      }),
  });

  const { data: stats } = useQuery<AutopaymentsStats>({
    queryKey: ['admin-autopayments-stats', queryParams],
    queryFn: () => adminAutopaymentsApi.getStats(queryParams),
  });

  const chargeMutation = useMutation({
    mutationFn: ({ cardId, amountKopeks }: { cardId: number; amountKopeks: number }) =>
      adminAutopaymentsApi.chargeCard(cardId, amountKopeks),
    onMutate: ({ cardId }) => setBusyCardId(cardId),
    onSuccess: (data) => {
      setToast({ message: data.message, type: 'success' });
      invalidateAutopayments();
    },
    onError: (error) => {
      setToast({
        message: apiErrorMessage(error, t('admin.autopayments.chargeError')),
        type: 'error',
      });
    },
    onSettled: () => setBusyCardId(null),
  });

  const unlinkMutation = useMutation({
    mutationFn: (cardId: number) => adminAutopaymentsApi.unlinkCard(cardId),
    onMutate: (cardId) => setBusyCardId(cardId),
    onSuccess: (data) => {
      setToast({ message: data.message, type: 'success' });
      invalidateAutopayments();
    },
    onError: (error) => {
      setToast({
        message: apiErrorMessage(error, t('admin.autopayments.unlinkError')),
        type: 'error',
      });
    },
    onSettled: () => setBusyCardId(null),
  });

  const methodOptions = Object.keys(stats?.by_method_type || {}).sort();

  const openUser = (user: AutopaymentUser) => {
    navigate(`/admin/users/${user.user_id}`);
  };

  const handleCharge = (user: AutopaymentUser, card: AutopaymentSavedCard) => {
    const title = cardTitle(card, translate);
    const input = window.prompt(
      t('admin.autopayments.chargePrompt', {
        user: user.full_name,
        card: title,
      }),
      '100',
    );
    if (input === null) return;

    const amountRub = Number(String(input).replace(',', '.').trim());
    if (!Number.isFinite(amountRub) || amountRub <= 0) {
      setToast({ message: t('admin.autopayments.invalidAmount'), type: 'error' });
      return;
    }

    const amountKopeks = Math.round(amountRub * 100);
    if (
      !window.confirm(
        t('admin.autopayments.chargeConfirm', {
          amount: formatAmount(amountRub),
          currency: currencySymbol,
          user: user.full_name,
          card: title,
        }),
      )
    ) {
      return;
    }

    chargeMutation.mutate({ cardId: card.id, amountKopeks });
  };

  const handleUnlink = (user: AutopaymentUser, card: AutopaymentSavedCard) => {
    const title = cardTitle(card, translate);
    if (
      !window.confirm(
        t('admin.autopayments.unlinkConfirm', {
          user: user.full_name,
          card: title,
        }),
      )
    ) {
      return;
    }
    unlinkMutation.mutate(card.id);
  };

  const getSubscriptionBadge = (user: AutopaymentUser) => {
    if (user.subscription_active) {
      return {
        label: user.subscription_end_date
          ? t('admin.autopayments.subscriptionActiveUntil', {
              date: formatDate(user.subscription_end_date),
            })
          : t('admin.autopayments.subscriptionActive'),
        className: 'bg-accent-500/15 text-accent-300',
      };
    }
    if (!user.subscription_status) {
      return {
        label: t('admin.autopayments.subscriptionNone'),
        className: 'bg-dark-700 text-dark-400',
      };
    }
    if (user.subscription_status === 'limited') {
      return {
        label: t('admin.autopayments.subscriptionLimited'),
        className: 'bg-amber-500/15 text-amber-400',
      };
    }
    if (user.subscription_status === 'disabled') {
      return {
        label: t('admin.autopayments.subscriptionDisabled'),
        className: 'bg-dark-700 text-dark-300',
      };
    }
    return {
      label: user.subscription_end_date
        ? t('admin.autopayments.subscriptionInactiveUntil', {
            date: formatDate(user.subscription_end_date),
          })
        : t('admin.autopayments.subscriptionInactive'),
      className: 'bg-dark-700 text-dark-300',
    };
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
            <h1 className="text-xl font-semibold text-dark-50">{t('admin.autopayments.title')}</h1>
            <p className="text-sm text-dark-400">{t('admin.autopayments.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-4 px-4 pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label={t('admin.autopayments.stats.usersWithCards')}
            value={stats?.users_with_cards ?? 0}
            color="blue"
          />
          <StatCard
            label={t('admin.autopayments.stats.activeCards')}
            value={stats?.total_active_cards ?? 0}
            color="amber"
          />
          <StatCard
            label={t('admin.autopayments.stats.usersWithAutopay')}
            value={stats?.users_with_autopay ?? 0}
            color="green"
            isActive={autopayOnly}
            onClick={() => setAutopayOnly((v) => !v)}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-dark-500">
              <SearchIcon />
            </div>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('admin.autopayments.searchPlaceholder')}
              className="w-full rounded-xl border border-dark-700/50 bg-dark-800/50 py-2.5 pl-10 pr-3 text-sm text-dark-100 placeholder:text-dark-500 focus:border-accent-500/40 focus:outline-none"
            />
          </div>
          <select
            value={methodType}
            onChange={(e) => setMethodType(e.target.value)}
            className="rounded-xl border border-dark-700/50 bg-dark-800/50 px-3 py-2.5 text-sm text-dark-100 focus:border-accent-500/40 focus:outline-none"
          >
            <option value="">{t('admin.autopayments.allMethods')}</option>
            {methodOptions.map((type) => (
              <option key={type} value={type}>
                {methodLabel(type, translate)} ({stats?.by_method_type?.[type] ?? 0})
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="rounded-xl border border-dark-700/40 bg-dark-800/30 p-8 text-center text-dark-400">
            {t('common.loading', 'Загрузка...')}
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-error-500/30 bg-error-500/10 p-6 text-center">
            <p className="mb-3 text-error-300">{t('admin.autopayments.loadError')}</p>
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
            {t('admin.autopayments.empty')}
          </div>
        ) : (
          <div className="space-y-3">
            {list.items.map((user) => (
              <div
                key={user.user_id}
                className="w-full rounded-xl border border-dark-700/40 bg-dark-800/40 p-4"
              >
                <button
                  type="button"
                  onClick={() => openUser(user)}
                  className="flex w-full flex-col gap-3 text-left transition hover:opacity-90 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium text-dark-50">{user.full_name}</span>
                      {user.username && (
                        <span className="text-sm text-dark-400">@{user.username}</span>
                      )}
                      {user.autopay_enabled && (
                        <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-xs text-green-400">
                          {t('admin.autopayments.autopayOn')}
                        </span>
                      )}
                      {(() => {
                        const badge = getSubscriptionBadge(user);
                        return (
                          <span className={`rounded-full px-2 py-0.5 text-xs ${badge.className}`}>
                            {badge.label}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-dark-500">
                      <span>ID {user.user_id}</span>
                      {user.telegram_id && <span>TG {user.telegram_id}</span>}
                      {user.email && <span className="truncate">{user.email}</span>}
                      <span>
                        {t('admin.autopayments.balance')}: {formatAmount(user.balance_kopeks / 100)}{' '}
                        {currencySymbol}
                      </span>
                      <span>
                        {t('admin.autopayments.linkedAt')}: {formatDate(user.last_linked_at)}
                      </span>
                    </div>
                  </div>
                  <div className="text-sm text-dark-400">
                    {t('admin.autopayments.cardsCount', { count: user.cards_count })}
                  </div>
                </button>

                <div className="mt-3 space-y-2">
                  {user.cards.map((card) => {
                    const isBusy = busyCardId === card.id;
                    return (
                      <div
                        key={card.id}
                        className="flex flex-col gap-2 rounded-lg border border-dark-700/50 bg-dark-900/50 p-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-dark-200">
                          <span>{card.method_type === 'sbp' ? '🏦' : '💳'}</span>
                          <span className="font-medium">{cardTitle(card, translate)}</span>
                          {(card.card_expiry_month || card.card_expiry_year) && (
                            <span className="text-dark-500">
                              {card.card_expiry_month}/{card.card_expiry_year}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCharge(user, card)}
                            className="rounded-lg border border-accent-500/40 bg-accent-500/15 px-3 py-1.5 text-xs font-medium text-accent-300 hover:bg-accent-500/25 disabled:opacity-40"
                          >
                            {isBusy && chargeMutation.isPending
                              ? t('admin.autopayments.charging')
                              : t('admin.autopayments.charge')}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUnlink(user, card)}
                            className="rounded-lg border border-error-500/40 bg-error-500/10 px-3 py-1.5 text-xs font-medium text-error-300 hover:bg-error-500/20 disabled:opacity-40"
                          >
                            {isBusy && unlinkMutation.isPending
                              ? t('admin.autopayments.unlinking')
                              : t('admin.autopayments.unlink')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {list && list.pages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-dark-700/50 px-3 py-2 text-sm text-dark-200 disabled:opacity-40"
            >
              {t('common.prev', 'Назад')}
            </button>
            <span className="text-sm text-dark-400">
              {t('admin.autopayments.pageInfo', {
                page: list.page,
                pages: list.pages,
                total: list.total,
              })}
            </span>
            <button
              type="button"
              disabled={page >= list.pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-dark-700/50 px-3 py-2 text-sm text-dark-200 disabled:opacity-40"
            >
              {t('common.next', 'Далее')}
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2">
          <div
            className={`rounded-xl border px-4 py-3 text-sm shadow-lg ${
              toast.type === 'success'
                ? 'border-green-500/40 bg-green-500/15 text-green-200'
                : 'border-error-500/40 bg-error-500/15 text-error-200'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
