import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { statsApi } from '../../api/admin';
import { SALES_STATS } from '../../constants/salesStats';
import { useCurrency } from '../../hooks/useCurrency';

const BanknotesIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
    />
  </svg>
);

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

  return (
    <div className="rounded-xl border border-dark-700 bg-dark-800/30 p-4 backdrop-blur sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-success-500/20 p-2 text-success-400 sm:p-2.5">
            <BanknotesIcon />
          </div>
          <div>
            <h2 className="text-base font-semibold text-dark-100 sm:text-lg">
              {t('admin.salesStats.recentPayments.title')}
            </h2>
            <p className="text-xs text-dark-400 sm:text-sm">
              {t('admin.salesStats.recentPayments.today', {
                amount: `${formatAmount(payments.total_today_kopeks / 100)} ${currencySymbol}`,
              })}
              <span className="hidden sm:inline">
                {' '}
                ·{' '}
                {t('admin.salesStats.recentPayments.week', {
                  amount: `${formatAmount(payments.total_week_kopeks / 100)} ${currencySymbol}`,
                })}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-dark-700">
              <th className="px-2 py-3 text-left text-xs font-medium text-dark-500">
                {t('admin.salesStats.recentPayments.user')}
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-dark-500">
                {t('admin.salesStats.recentPayments.type')}
              </th>
              <th className="px-2 py-3 text-right text-xs font-medium text-dark-500">
                {t('admin.salesStats.recentPayments.amount')}
              </th>
              <th className="px-2 py-3 text-left text-xs font-medium text-dark-500">
                {t('admin.salesStats.recentPayments.method')}
              </th>
              <th className="px-2 py-3 text-right text-xs font-medium text-dark-500">
                {t('admin.salesStats.recentPayments.date')}
              </th>
            </tr>
          </thead>
          <tbody>
            {payments.payments.slice(0, 10).map((payment) => (
              <tr
                key={payment.id}
                className="border-b border-dark-700/50 transition-colors hover:bg-dark-800/50"
              >
                <td className="px-2 py-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/users/${payment.user_id}`)}
                    className="text-left transition-colors hover:opacity-80"
                  >
                    <div className="text-sm font-medium text-dark-100 underline decoration-dark-600 underline-offset-2 hover:decoration-dark-400">
                      {payment.display_name}
                    </div>
                    {payment.username && (
                      <div className="text-xs text-dark-500">@{payment.username}</div>
                    )}
                  </button>
                </td>
                <td className="px-2 py-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${
                      payment.type === 'deposit'
                        ? 'bg-success-500/20 text-success-400'
                        : 'bg-accent-500/20 text-accent-400'
                    }`}
                  >
                    {payment.type_display}
                  </span>
                </td>
                <td className="px-2 py-3 text-right">
                  <span className="font-semibold text-dark-100">
                    {formatAmount(payment.amount_rubles)} {currencySymbol}
                  </span>
                </td>
                <td className="px-2 py-3">
                  <span className="text-xs text-dark-400">{payment.payment_method || '-'}</span>
                </td>
                <td className="px-2 py-3 text-right">
                  <span className="text-xs text-dark-400">{formatDate(payment.created_at)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-2 md:hidden">
        {payments.payments.slice(0, 10).map((payment) => (
          <div key={payment.id} className="rounded-lg bg-dark-900/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span
                  className={`whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] ${
                    payment.type === 'deposit'
                      ? 'bg-success-500/20 text-success-400'
                      : 'bg-accent-500/20 text-accent-400'
                  }`}
                >
                  {payment.type_display}
                </span>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/users/${payment.user_id}`)}
                  className="truncate text-sm font-medium text-dark-100 underline decoration-dark-600 underline-offset-2 transition-colors hover:decoration-dark-400"
                >
                  {payment.display_name}
                </button>
              </div>
              <span className="ml-2 whitespace-nowrap text-sm font-semibold text-dark-100">
                {formatAmount(payment.amount_rubles)} {currencySymbol}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-dark-500">
              <span>{payment.payment_method || '-'}</span>
              <span>{formatDate(payment.created_at)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
