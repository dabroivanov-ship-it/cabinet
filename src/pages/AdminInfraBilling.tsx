import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import {
  adminInfraBillingApi,
  type InfraProvider,
  type InfraServer,
} from '../api/adminInfraBilling';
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

const PlusIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const SyncIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
    />
  </svg>
);

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function apiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'paid':
      return 'bg-success-500/20 text-success-400';
    case 'due_soon':
      return 'bg-amber-500/20 text-amber-400';
    case 'due_today':
      return 'bg-orange-500/20 text-orange-400';
    case 'overdue':
      return 'bg-error-500/20 text-error-400';
    default:
      return 'bg-dark-600 text-dark-400';
  }
}

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  color: 'blue' | 'green' | 'amber' | 'red';
}

function StatCard({ label, value, hint, color }: StatCardProps) {
  const colors: Record<string, string> = {
    blue: 'border-accent-500/30 bg-accent-500/10',
    green: 'border-success-500/30 bg-success-500/10',
    amber: 'border-amber-500/30 bg-amber-500/10',
    red: 'border-error-500/30 bg-error-500/10',
  };

  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <div className="text-2xl font-bold text-dark-50">{value}</div>
      <div className="text-sm text-dark-400">{label}</div>
      {hint ? <div className="mt-1 text-xs text-dark-500">{hint}</div> : null}
    </div>
  );
}

type ProviderFormState = {
  name: string;
  website: string;
  login_url: string;
  notes: string;
};

type ServerFormState = {
  name: string;
  provider_id: string;
  address: string;
  billing_amount_rub: string;
  billing_cycle_days: string;
  next_due_date: string;
  notes: string;
  is_active: boolean;
};

type MarkPaidFormState = {
  amount_rub: string;
  notes: string;
  extend_due_date: string;
};

const emptyProviderForm = (): ProviderFormState => ({
  name: '',
  website: '',
  login_url: '',
  notes: '',
});

const emptyServerForm = (): ServerFormState => ({
  name: '',
  provider_id: '',
  address: '',
  billing_amount_rub: '',
  billing_cycle_days: '30',
  next_due_date: '',
  notes: '',
  is_active: true,
});

export default function AdminInfraBilling() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Remnawave CRM amounts are in USD major units (stored *100)
  const formatUsd = (kopeks: number | null) => {
    if (kopeks == null) return '—';
    return `$${(kopeks / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };
  const { capabilities } = usePlatform();

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [providerModal, setProviderModal] = useState<InfraProvider | 'new' | null>(null);
  const [providerForm, setProviderForm] = useState<ProviderFormState>(emptyProviderForm());
  const [serverModal, setServerModal] = useState<InfraServer | 'new' | null>(null);
  const [serverForm, setServerForm] = useState<ServerFormState>(emptyServerForm());
  const [markPaidModal, setMarkPaidModal] = useState<InfraServer | null>(null);
  const [markPaidForm, setMarkPaidForm] = useState<MarkPaidFormState>({
    amount_rub: '',
    notes: '',
    extend_due_date: '',
  });
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-infra-dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-infra-providers'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-infra-servers'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-infra-payments'] });
  };

  const { data: dashboard, isLoading: dashboardLoading, isError: dashboardError } = useQuery({
    queryKey: ['admin-infra-dashboard'],
    queryFn: adminInfraBillingApi.getDashboard,
  });

  const { data: providersData, isLoading: providersLoading, isError: providersError } = useQuery({
    queryKey: ['admin-infra-providers'],
    queryFn: adminInfraBillingApi.listProviders,
  });

  const { data: serversData, isLoading: serversLoading, isError: serversError } = useQuery({
    queryKey: ['admin-infra-servers', statusFilter],
    queryFn: () =>
      adminInfraBillingApi.listServers({
        payment_status: statusFilter || undefined,
      }),
  });

  const { data: paymentsData, isLoading: paymentsLoading } = useQuery({
    queryKey: ['admin-infra-payments'],
    queryFn: () => adminInfraBillingApi.listPayments(),
  });

  const syncMutation = useMutation({
    mutationFn: adminInfraBillingApi.syncNodes,
    onSuccess: (result) => {
      setToast({ message: result.message, type: 'success' });
      invalidateAll();
    },
    onError: (error) =>
      setToast({
        message: apiErrorMessage(error, t('admin.infraBilling.syncError')),
        type: 'error',
      }),
  });

  const saveProviderMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: providerForm.name.trim(),
        website: providerForm.website.trim() || null,
        login_url: providerForm.login_url.trim() || null,
        notes: providerForm.notes.trim() || null,
      };
      if (providerModal && providerModal !== 'new') {
        return adminInfraBillingApi.updateProvider(providerModal.id, payload);
      }
      return adminInfraBillingApi.createProvider(payload);
    },
    onSuccess: () => {
      setProviderModal(null);
      setProviderForm(emptyProviderForm());
      invalidateAll();
      setToast({ message: t('admin.infraBilling.providerSaved'), type: 'success' });
    },
    onError: (error) =>
      setToast({
        message: apiErrorMessage(error, t('admin.infraBilling.saveError')),
        type: 'error',
      }),
  });

  const deleteProviderMutation = useMutation({
    mutationFn: adminInfraBillingApi.deleteProvider,
    onSuccess: () => {
      invalidateAll();
      setToast({ message: t('admin.infraBilling.providerDeleted'), type: 'success' });
    },
    onError: (error) =>
      setToast({
        message: apiErrorMessage(error, t('admin.infraBilling.deleteError')),
        type: 'error',
      }),
  });

  const saveServerMutation = useMutation({
    mutationFn: async () => {
      const amountRub = parseFloat(serverForm.billing_amount_rub.replace(',', '.'));
      const payload = {
        name: serverForm.name.trim(),
        provider_id: serverForm.provider_id ? Number(serverForm.provider_id) : null,
        address: serverForm.address.trim() || null,
        billing_amount_kopeks: Number.isFinite(amountRub) ? Math.round(amountRub * 100) : null,
        billing_cycle_days: Number(serverForm.billing_cycle_days) || 30,
        next_due_date: serverForm.next_due_date || null,
        notes: serverForm.notes.trim() || null,
        is_active: serverForm.is_active,
      };
      if (serverModal && serverModal !== 'new') {
        return adminInfraBillingApi.updateServer(serverModal.id, payload);
      }
      return adminInfraBillingApi.createServer(payload);
    },
    onSuccess: () => {
      setServerModal(null);
      setServerForm(emptyServerForm());
      invalidateAll();
      setToast({ message: t('admin.infraBilling.serverSaved'), type: 'success' });
    },
    onError: (error) =>
      setToast({
        message: apiErrorMessage(error, t('admin.infraBilling.saveError')),
        type: 'error',
      }),
  });

  const markPaidMutation = useMutation({
    mutationFn: async () => {
      if (!markPaidModal) throw new Error('No server selected');
      const amountRub = parseFloat(markPaidForm.amount_rub.replace(',', '.'));
      if (!Number.isFinite(amountRub) || amountRub <= 0) {
        throw new Error(t('admin.infraBilling.invalidAmount'));
      }
      return adminInfraBillingApi.markPaid(markPaidModal.id, {
        amount_kopeks: Math.round(amountRub * 100),
        notes: markPaidForm.notes.trim() || null,
        extend_due_date: markPaidForm.extend_due_date || null,
      });
    },
    onSuccess: () => {
      setMarkPaidModal(null);
      setMarkPaidForm({ amount_rub: '', notes: '', extend_due_date: '' });
      invalidateAll();
      setToast({ message: t('admin.infraBilling.markPaidSuccess'), type: 'success' });
    },
    onError: (error) =>
      setToast({
        message: apiErrorMessage(error, t('admin.infraBilling.markPaidError')),
        type: 'error',
      }),
  });

  const formatKopeks = (kopeks: number | null) => formatUsd(kopeks);

  const openProviderModal = (provider: InfraProvider | 'new') => {
    if (provider === 'new') {
      setProviderForm(emptyProviderForm());
    } else {
      setProviderForm({
        name: provider.name,
        website: provider.website || '',
        login_url: provider.login_url || '',
        notes: provider.notes || '',
      });
    }
    setProviderModal(provider);
  };

  const openServerModal = (server: InfraServer | 'new') => {
    if (server === 'new') {
      setServerForm(emptyServerForm());
    } else {
      setServerForm({
        name: server.name,
        provider_id: server.provider_id ? String(server.provider_id) : '',
        address: server.address || '',
        billing_amount_rub:
          server.billing_amount_kopeks != null ? String(server.billing_amount_kopeks / 100) : '',
        billing_cycle_days: String(server.billing_cycle_days),
        next_due_date: server.next_due_date || '',
        notes: server.notes || '',
        is_active: server.is_active,
      });
    }
    setServerModal(server);
  };

  const openMarkPaidModal = (server: InfraServer) => {
    setMarkPaidForm({
      amount_rub:
        server.billing_amount_kopeks != null ? String(server.billing_amount_kopeks / 100) : '',
      notes: '',
      extend_due_date: '',
    });
    setMarkPaidModal(server);
  };

  const providers = providersData?.items || [];
  const servers = serversData?.items || [];
  const payments = paymentsData?.items || [];

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {!capabilities.hasBackButton && (
            <button
              onClick={() => navigate('/admin/remnawave')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
            >
              <BackIcon />
            </button>
          )}
          <div>
            <h1 className="text-xl font-semibold text-dark-100">{t('admin.infraBilling.title')}</h1>
            <p className="text-sm text-dark-400">{t('admin.infraBilling.subtitle')}</p>
          </div>
        </div>
        <button
          onClick={() => syncMutation.mutate()}
          disabled={syncMutation.isPending}
          className="flex items-center justify-center gap-2 rounded-lg border border-accent-500/40 bg-accent-500/10 px-4 py-2 text-accent-400 transition-colors hover:bg-accent-500/20 disabled:opacity-50"
        >
          <SyncIcon />
          {syncMutation.isPending ? t('admin.infraBilling.syncing') : t('admin.infraBilling.sync')}
        </button>
      </div>

      {(dashboardError || providersError || serversError) && (
        <div className="mb-4 rounded-xl border border-error-500/30 bg-error-500/10 px-4 py-3 text-sm text-error-400">
          {t('admin.infraBilling.loadError')}
        </div>
      )}

      {dashboardLoading ? (
        <div className="mb-6 flex justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      ) : dashboard ? (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label={t('admin.infraBilling.stats.monthlyTotal')}
              value={formatKopeks(dashboard.total_monthly_kopeks)}
              hint={
                dashboard.monthly_is_estimated
                  ? t('admin.infraBilling.stats.monthlyEstimated')
                  : dashboard.paid_this_month_kopeks
                    ? t('admin.infraBilling.stats.paidThisMonth', {
                        amount: formatKopeks(dashboard.paid_this_month_kopeks),
                      })
                    : undefined
              }
              color="blue"
            />
            <StatCard
              label={t('admin.infraBilling.stats.overdue')}
              value={dashboard.overdue_count ?? dashboard.by_status.overdue ?? 0}
              hint={
                (dashboard.overdue_amount_kopeks ?? 0) > 0
                  ? formatKopeks(dashboard.overdue_amount_kopeks ?? 0)
                  : undefined
              }
              color="red"
            />
            <StatCard
              label={t('admin.infraBilling.stats.dueSoon')}
              value={dashboard.upcoming_count}
              hint={
                (dashboard.upcoming_amount_kopeks ?? 0) > 0
                  ? formatKopeks(dashboard.upcoming_amount_kopeks ?? 0)
                  : undefined
              }
              color="amber"
            />
            <StatCard
              label={t('admin.infraBilling.stats.paid')}
              value={dashboard.by_status.paid || 0}
              color="green"
            />
          </div>

          {((dashboard.overdue && dashboard.overdue.length > 0) ||
            (dashboard.upcoming && dashboard.upcoming.length > 0)) && (
            <div className="mb-8 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-error-500/20 bg-dark-800/60 p-4">
                <h3 className="mb-3 text-sm font-medium text-error-400">
                  {t('admin.infraBilling.overdueTitle')}
                </h3>
                {!dashboard.overdue || dashboard.overdue.length === 0 ? (
                  <p className="text-sm text-dark-500">{t('admin.infraBilling.noOverdue')}</p>
                ) : (
                  <ul className="space-y-2">
                    {dashboard.overdue.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-dark-100">{item.name}</div>
                          <div className="text-xs text-dark-500">
                            {item.provider_name || t('admin.infraBilling.noProvider')}
                            {item.next_due_date ? ` · ${item.next_due_date}` : ''}
                          </div>
                        </div>
                        <div className="shrink-0 text-dark-300">
                          {formatKopeks(item.billing_amount_kopeks)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-dark-800/60 p-4">
                <h3 className="mb-3 text-sm font-medium text-amber-400">
                  {t('admin.infraBilling.upcomingTitle')}
                </h3>
                {!dashboard.upcoming || dashboard.upcoming.length === 0 ? (
                  <p className="text-sm text-dark-500">{t('admin.infraBilling.noUpcoming')}</p>
                ) : (
                  <ul className="space-y-2">
                    {dashboard.upcoming.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-dark-100">{item.name}</div>
                          <div className="text-xs text-dark-500">
                            {item.provider_name || t('admin.infraBilling.noProvider')}
                            {item.next_due_date ? ` · ${item.next_due_date}` : ''}
                          </div>
                        </div>
                        <div className="shrink-0 text-dark-300">
                          {formatKopeks(item.billing_amount_kopeks)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}

      <div className="mb-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-medium text-dark-100">{t('admin.infraBilling.providersTitle')}</h2>
          <button
            onClick={() => openProviderModal('new')}
            className="flex items-center gap-2 rounded-lg bg-accent-500 px-3 py-1.5 text-sm text-white hover:bg-accent-600"
          >
            <PlusIcon />
            {t('admin.infraBilling.addProvider')}
          </button>
        </div>
        {providersLoading ? (
          <div className="py-6 text-center text-dark-400">{t('common.loading')}</div>
        ) : providers.length === 0 ? (
          <div className="rounded-xl border border-dark-700 bg-dark-800/50 p-6 text-center text-dark-400">
            {t('admin.infraBilling.noProviders')}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {providers.map((provider) => (
              <div key={provider.id} className="rounded-xl border border-dark-700 bg-dark-800 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-dark-100">{provider.name}</h3>
                    <p className="mt-1 text-xs text-dark-500">
                      {t('admin.infraBilling.serversCount', { count: provider.servers_count })}
                    </p>
                    {provider.login_url && (
                      <a
                        href={provider.login_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block text-xs text-accent-400 hover:underline"
                      >
                        {t('admin.infraBilling.openPanel')}
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openProviderModal(provider)}
                      className="rounded-lg border border-dark-600 px-2 py-1 text-xs text-dark-300 hover:border-accent-500"
                    >
                      {t('common.edit')}
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(t('admin.infraBilling.deleteProviderConfirm'))) {
                          deleteProviderMutation.mutate(provider.id);
                        }
                      }}
                      className="rounded-lg border border-dark-600 px-2 py-1 text-xs text-error-400 hover:border-error-500"
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-medium text-dark-100">{t('admin.infraBilling.serversTitle')}</h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-dark-700 bg-dark-800 px-3 py-1.5 text-sm text-dark-200"
            >
              <option value="">{t('admin.infraBilling.allStatuses')}</option>
              <option value="paid">{t('admin.infraBilling.status.paid')}</option>
              <option value="due_soon">{t('admin.infraBilling.status.due_soon')}</option>
              <option value="due_today">{t('admin.infraBilling.status.due_today')}</option>
              <option value="overdue">{t('admin.infraBilling.status.overdue')}</option>
              <option value="unknown">{t('admin.infraBilling.status.unknown')}</option>
            </select>
            <button
              onClick={() => openServerModal('new')}
              className="flex items-center gap-2 rounded-lg bg-accent-500 px-3 py-1.5 text-sm text-white hover:bg-accent-600"
            >
              <PlusIcon />
              {t('admin.infraBilling.addServer')}
            </button>
          </div>
        </div>

        {serversLoading ? (
          <div className="py-6 text-center text-dark-400">{t('common.loading')}</div>
        ) : servers.length === 0 ? (
          <div className="rounded-xl border border-dark-700 bg-dark-800/50 p-6 text-center text-dark-400">
            {t('admin.infraBilling.noServers')}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-dark-700">
            <table className="min-w-full text-sm">
              <thead className="bg-dark-800/80 text-left text-dark-400">
                <tr>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.name')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.provider')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.address')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.amount')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.nextDue')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.status')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {servers.map((server) => (
                  <tr key={server.id} className="border-t border-dark-700/80 bg-dark-900/40">
                    <td className="px-4 py-3 font-medium text-dark-100">{server.name}</td>
                    <td className="px-4 py-3 text-dark-300">{server.provider_name || '—'}</td>
                    <td className="px-4 py-3 text-dark-400">{server.address || '—'}</td>
                    <td className="px-4 py-3 text-dark-300">{formatKopeks(server.billing_amount_kopeks)}</td>
                    <td className="px-4 py-3 text-dark-300">{formatDate(server.next_due_date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs ${statusBadgeClass(server.payment_status)}`}
                      >
                        {t(`admin.infraBilling.status.${server.payment_status}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openServerModal(server)}
                          className="rounded border border-dark-600 px-2 py-1 text-xs text-dark-300 hover:border-accent-500"
                        >
                          {t('common.edit')}
                        </button>
                        <button
                          onClick={() => openMarkPaidModal(server)}
                          className="rounded border border-success-500/40 px-2 py-1 text-xs text-success-400 hover:bg-success-500/10"
                        >
                          {t('admin.infraBilling.markPaid')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-medium text-dark-100">{t('admin.infraBilling.paymentsTitle')}</h2>
          <span className="text-sm text-dark-500">
            {t('admin.infraBilling.paymentsCount', { count: paymentsData?.total ?? payments.length })}
          </span>
        </div>
        {paymentsLoading ? (
          <div className="py-6 text-center text-dark-400">{t('common.loading')}</div>
        ) : payments.length === 0 ? (
          <div className="rounded-xl border border-dark-700 bg-dark-800/50 p-6 text-center text-dark-400">
            {t('admin.infraBilling.noPayments')}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-dark-700">
            <table className="min-w-full text-sm">
              <thead className="bg-dark-800/80 text-left text-dark-400">
                <tr>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.paidAt')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.provider')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.server')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.amount')}</th>
                  <th className="px-4 py-3">{t('admin.infraBilling.columns.source')}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-t border-dark-700/80 bg-dark-900/40">
                    <td className="px-4 py-3 text-dark-300">{formatDate(payment.paid_at)}</td>
                    <td className="px-4 py-3 text-dark-300">{payment.provider_name || '—'}</td>
                    <td className="px-4 py-3 text-dark-100">{payment.server_name || '—'}</td>
                    <td className="px-4 py-3 text-dark-100">{formatKopeks(payment.amount_kopeks)}</td>
                    <td className="px-4 py-3 text-dark-400">
                      {t(`admin.infraBilling.source.${payment.source}`, payment.source)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {providerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-dark-700 bg-dark-900 p-5">
            <h3 className="mb-4 text-lg font-medium text-dark-100">
              {providerModal === 'new'
                ? t('admin.infraBilling.addProvider')
                : t('admin.infraBilling.editProvider')}
            </h3>
            <div className="space-y-3">
              <input
                value={providerForm.name}
                onChange={(e) => setProviderForm({ ...providerForm, name: e.target.value })}
                placeholder={t('admin.infraBilling.fields.providerName')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <input
                value={providerForm.website}
                onChange={(e) => setProviderForm({ ...providerForm, website: e.target.value })}
                placeholder={t('admin.infraBilling.fields.website')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <input
                value={providerForm.login_url}
                onChange={(e) => setProviderForm({ ...providerForm, login_url: e.target.value })}
                placeholder={t('admin.infraBilling.fields.loginUrl')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <textarea
                value={providerForm.notes}
                onChange={(e) => setProviderForm({ ...providerForm, notes: e.target.value })}
                placeholder={t('admin.infraBilling.fields.notes')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
                rows={3}
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setProviderModal(null)}
                className="rounded-lg border border-dark-600 px-4 py-2 text-sm text-dark-300"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={() => saveProviderMutation.mutate()}
                disabled={!providerForm.name.trim() || saveProviderMutation.isPending}
                className="rounded-lg bg-accent-500 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {serverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-dark-700 bg-dark-900 p-5">
            <h3 className="mb-4 text-lg font-medium text-dark-100">
              {serverModal === 'new'
                ? t('admin.infraBilling.addServer')
                : t('admin.infraBilling.editServer')}
            </h3>
            <div className="space-y-3">
              <input
                value={serverForm.name}
                onChange={(e) => setServerForm({ ...serverForm, name: e.target.value })}
                placeholder={t('admin.infraBilling.fields.serverName')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <select
                value={serverForm.provider_id}
                onChange={(e) => setServerForm({ ...serverForm, provider_id: e.target.value })}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              >
                <option value="">{t('admin.infraBilling.noProvider')}</option>
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                value={serverForm.address}
                onChange={(e) => setServerForm({ ...serverForm, address: e.target.value })}
                placeholder={t('admin.infraBilling.fields.address')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={serverForm.billing_amount_rub}
                  onChange={(e) => setServerForm({ ...serverForm, billing_amount_rub: e.target.value })}
                  placeholder={t('admin.infraBilling.fields.amountRub')}
                  className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
                />
                <input
                  value={serverForm.billing_cycle_days}
                  onChange={(e) => setServerForm({ ...serverForm, billing_cycle_days: e.target.value })}
                  placeholder={t('admin.infraBilling.fields.cycleDays')}
                  className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
                />
              </div>
              <input
                type="date"
                value={serverForm.next_due_date}
                onChange={(e) => setServerForm({ ...serverForm, next_due_date: e.target.value })}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <textarea
                value={serverForm.notes}
                onChange={(e) => setServerForm({ ...serverForm, notes: e.target.value })}
                placeholder={t('admin.infraBilling.fields.notes')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
                rows={2}
              />
              <label className="flex items-center gap-2 text-sm text-dark-300">
                <input
                  type="checkbox"
                  checked={serverForm.is_active}
                  onChange={(e) => setServerForm({ ...serverForm, is_active: e.target.checked })}
                />
                {t('admin.infraBilling.fields.active')}
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setServerModal(null)}
                className="rounded-lg border border-dark-600 px-4 py-2 text-sm text-dark-300"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={() => saveServerMutation.mutate()}
                disabled={!serverForm.name.trim() || saveServerMutation.isPending}
                className="rounded-lg bg-accent-500 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {markPaidModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-dark-700 bg-dark-900 p-5">
            <h3 className="mb-1 text-lg font-medium text-dark-100">{t('admin.infraBilling.markPaidTitle')}</h3>
            <p className="mb-4 text-sm text-dark-400">{markPaidModal.name}</p>
            <div className="space-y-3">
              <input
                value={markPaidForm.amount_rub}
                onChange={(e) => setMarkPaidForm({ ...markPaidForm, amount_rub: e.target.value })}
                placeholder={t('admin.infraBilling.fields.amountRub')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <input
                type="date"
                value={markPaidForm.extend_due_date}
                onChange={(e) => setMarkPaidForm({ ...markPaidForm, extend_due_date: e.target.value })}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
              />
              <p className="text-xs text-dark-500">{t('admin.infraBilling.extendDueHint')}</p>
              <textarea
                value={markPaidForm.notes}
                onChange={(e) => setMarkPaidForm({ ...markPaidForm, notes: e.target.value })}
                placeholder={t('admin.infraBilling.fields.notes')}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-dark-100"
                rows={2}
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setMarkPaidModal(null)}
                className="rounded-lg border border-dark-600 px-4 py-2 text-sm text-dark-300"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={() => markPaidMutation.mutate()}
                disabled={markPaidMutation.isPending}
                className="rounded-lg bg-success-600 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {t('admin.infraBilling.confirmMarkPaid')}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-lg px-4 py-3 text-sm shadow-lg ${
            toast.type === 'success' ? 'bg-success-600 text-white' : 'bg-error-600 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
