import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { statsApi } from '../../api/admin';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';
import { IconReceipt } from './icons';
import { methodLabel } from './helpers';

export function RecentPaymentsSection() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { formatAmount, currencySymbol } = useCurrency();

  const { data: payments } = useQuery({
    queryKey: ['sales-stats', 'recent-payments'],
    queryFn: () => statsApi.getRecentPayments(20),
    staleTime: SALES_STATS.STALE_TIME,
  });

  if (!payments || payments.payments.length === 0) {
    return null;
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language, {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

  const visiblePayments = payments.payments.slice(0, 10);

  return (
    <section className="rounded-2xl border border-dark-700/60 bg-gradient-to-b from-dark-800/50 to-dark-900/40 p-4 shadow-[0_8px_30px_rgba(0,0,0,0.12)] sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-success-500/25 bg-success-500/15 text-success-400">
            <IconReceipt className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-dark-100 sm:text-base">
              {t('admin.salesStats.recentPayments.title')}
            </h2>
            <p className="text-xs text-dark-400">
              {t('admin.salesStats.recentPayments.today', {
                amount: `${formatAmount(payments.total_today_kopeks / 100)} ${currencySymbol}`,
              })}
              <span className="hidden sm:inline">
                {' · '}
                {t('admin.salesStats.recentPayments.week', {
                  amount: `${formatAmount(payments.total_week_kopeks / 100)} ${currencySymbol}`,
                })}
              </span>
            </p>
          </div>
        </div>
        <span className="rounded-full border border-dark-700/60 bg-dark-800/60 px-2.5 py-1 text-xs text-dark-400">
          {payments.total_count}
        </span>
      </div>

      <div className="hidden md:block">
        <table className="w-full">
          <thead>
            <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-dark-500">
              <th className="px-2 pb-2">{t('admin.salesStats.recentPayments.user')}</th>
              <th className="px-2 pb-2">{t('admin.salesStats.recentPayments.type')}</th>
              <th className="px-2 pb-2 text-right">{t('admin.salesStats.recentPayments.amount')}</th>
              <th className="px-2 pb-2">{t('admin.salesStats.recentPayments.method')}</th>
              <th className="px-2 pb-2 text-right">{t('admin.salesStats.recentPayments.date')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-700/40">
            {visiblePayments.map((payment) => (
              <tr key={payment.id} className="transition-colors hover:bg-dark-800/40">
                <td className="px-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/users/${payment.user_id}`)}
                    className="text-left transition-opacity hover:opacity-80"
                  >
                    <div className="text-sm font-medium text-dark-100">{payment.display_name}</div>
                    {payment.username && <div className="text-xs text-dark-500">@{payment.username}</div>}
                  </button>
                </td>
                <td className="px-2 py-2.5">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      payment.type === 'deposit'
                        ? 'bg-success-500/15 text-success-400'
                        : 'bg-accent-500/15 text-accent-300'
                    }`}
                  >
                    {payment.type_display}
                  </span>
                </td>
                <td className="px-2 py-2.5 text-right text-sm font-semibold text-dark-50">
                  {formatAmount(payment.amount_rubles)} {currencySymbol}
                </td>
                <td className="px-2 py-2.5 text-xs text-dark-400">
                  {payment.payment_method ? methodLabel(payment.payment_method) : '—'}
                </td>
                <td className="px-2 py-2.5 text-right text-xs text-dark-400">
                  {formatDate(payment.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2 md:hidden">
        {visiblePayments.map((payment) => (
          <div
            key={payment.id}
            className="rounded-xl border border-dark-700/50 bg-dark-900/40 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                    payment.type === 'deposit'
                      ? 'bg-success-500/15 text-success-400'
                      : 'bg-accent-500/15 text-accent-300'
                  }`}
                >
                  {payment.type_display}
                </span>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/users/${payment.user_id}`)}
                  className="truncate text-sm font-medium text-dark-100"
                >
                  {payment.display_name}
                </button>
              </div>
              <span className="shrink-0 text-sm font-semibold text-dark-50">
                {formatAmount(payment.amount_rubles)} {currencySymbol}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-dark-500">
              <span>{payment.payment_method ? methodLabel(payment.payment_method) : '—'}</span>
              <span>{formatDate(payment.created_at)}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
