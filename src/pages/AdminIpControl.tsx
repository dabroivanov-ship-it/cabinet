import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminIpControlApi, type IpControlOffender } from '@/api/adminIpControl';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { usePlatform } from '@/platform/hooks/usePlatform';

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

function formatScanTime(value: string | null, fallback: string): string {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString();
}

function OffenderName({ item, unknown }: { item: IpControlOffender; unknown: string }) {
  if (item.full_name) return <>{item.full_name}</>;
  if (item.username) return <>@{item.username}</>;
  if (item.email) return <>{item.email}</>;
  if (item.telegram_id) return <>ID {item.telegram_id}</>;
  return <>{unknown} #{item.panel_user_id}</>;
}

export default function AdminIpControl() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { capabilities } = usePlatform();
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-ip-control'],
    queryFn: adminIpControlApi.getStatus,
  });

  const scanMutation = useMutation({
    mutationFn: adminIpControlApi.scanNow,
    onSuccess: (result) => {
      queryClient.setQueryData(['admin-ip-control'], result);
      setFormError(null);
    },
    onError: () => setFormError(t('admin.ipControl.errors.scanFailed')),
  });

  const saveMutation = useMutation({
    mutationFn: adminIpControlApi.updateSettings,
    onSuccess: (result) => {
      queryClient.setQueryData(['admin-ip-control'], result);
      setFormError(null);
    },
    onError: () => setFormError(t('admin.ipControl.errors.saveFailed')),
  });

  const offenders = useMemo(() => data?.offenders ?? [], [data]);

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {!capabilities.hasBackButton && (
            <button
              type="button"
              onClick={() => navigate('/admin/remnawave')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
              aria-label={t('admin.ipControl.back')}
            >
              <BackIcon />
            </button>
          )}
          <div>
            <h1 className="text-xl font-semibold text-dark-100">{t('admin.ipControl.title')}</h1>
            <p className="text-sm text-dark-400">{t('admin.ipControl.subtitle')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => scanMutation.mutate()}
          disabled={scanMutation.isPending || !data?.remnawave_configured}
          className="rounded-lg bg-accent-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-600 disabled:opacity-50"
        >
          {scanMutation.isPending ? t('admin.ipControl.scanning') : t('admin.ipControl.scanNow')}
        </button>
      </div>

      {formError && (
        <div className="mb-4 rounded-lg border border-error-500/30 bg-error-500/10 p-3">
          <p className="text-sm text-error-400">{formError}</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      ) : error || !data ? (
        <div className="py-12 text-center">
          <p className="text-error-400">{t('admin.ipControl.errors.loadFailed')}</p>
        </div>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-dark-700 bg-dark-800 p-4">
              <div className="text-2xl font-bold text-dark-100">{data.offender_count}</div>
              <div className="text-xs text-dark-400">{t('admin.ipControl.stats.offenders')}</div>
            </div>
            <div className="rounded-xl border border-dark-700 bg-dark-800 p-4">
              <div className="text-2xl font-bold text-dark-100">{data.users_checked}</div>
              <div className="text-xs text-dark-400">{t('admin.ipControl.stats.checked')}</div>
            </div>
            <div className="rounded-xl border border-dark-700 bg-dark-800 p-4">
              <div className="text-2xl font-bold text-dark-100">{data.threshold}</div>
              <div className="text-xs text-dark-400">{t('admin.ipControl.stats.threshold')}</div>
            </div>
            <div className="rounded-xl border border-dark-700 bg-dark-800 p-4">
              <div className="text-sm font-semibold text-dark-100">
                {formatScanTime(data.scanned_at, t('admin.ipControl.never'))}
              </div>
              <div className="text-xs text-dark-400">{t('admin.ipControl.stats.lastScan')}</div>
            </div>
          </div>

          {!data.remnawave_configured && (
            <div className="mb-6 rounded-lg border border-warning-500/30 bg-warning-500/10 p-3">
              <p className="text-sm text-warning-400">{t('admin.ipControl.remnawaveMissing')}</p>
            </div>
          )}

          <PermissionGate permission="settings:edit">
            <div className="mb-6 rounded-xl border border-dark-700 bg-dark-800 p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-dark-100">
                    {t('admin.ipControl.settingsTitle')}
                  </h2>
                  <p className="mt-1 text-xs text-dark-400">{t('admin.ipControl.settingsHint')}</p>
                </div>
                <label className="flex items-center gap-2 text-sm text-dark-200">
                  <input
                    type="checkbox"
                    checked={data.enabled}
                    onChange={(event) => saveMutation.mutate({ enabled: event.target.checked })}
                    className="h-4 w-4 rounded border-dark-600"
                  />
                  {t('admin.ipControl.enabled')}
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-sm text-dark-300">
                  {t('admin.ipControl.fields.threshold')}
                  <input
                    type="number"
                    min={2}
                    defaultValue={data.threshold}
                    key={`threshold-${data.threshold}`}
                    onBlur={(event) => {
                      const value = Number(event.target.value);
                      if (value !== data.threshold && value >= 2) {
                        saveMutation.mutate({ threshold: value });
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-dark-600 bg-dark-900 px-3 py-2 text-dark-100"
                  />
                </label>
                <label className="text-sm text-dark-300">
                  {t('admin.ipControl.fields.window')}
                  <input
                    type="number"
                    min={1}
                    defaultValue={data.window_hours}
                    key={`window-${data.window_hours}`}
                    onBlur={(event) => {
                      const value = Number(event.target.value);
                      if (value !== data.window_hours && value >= 1) {
                        saveMutation.mutate({ window_hours: value });
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-dark-600 bg-dark-900 px-3 py-2 text-dark-100"
                  />
                </label>
                <label className="text-sm text-dark-300">
                  {t('admin.ipControl.fields.interval')}
                  <input
                    type="number"
                    min={5}
                    defaultValue={data.interval_minutes}
                    key={`interval-${data.interval_minutes}`}
                    onBlur={(event) => {
                      const value = Number(event.target.value);
                      if (value !== data.interval_minutes && value >= 5) {
                        saveMutation.mutate({ interval_minutes: value });
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-dark-600 bg-dark-900 px-3 py-2 text-dark-100"
                  />
                </label>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm text-dark-300">
                  {t('admin.ipControl.fields.chatId')}
                  <input
                    type="text"
                    inputMode="numeric"
                    defaultValue={data.chat_id ?? ''}
                    key={`chat-${data.chat_id ?? ''}`}
                    placeholder={data.default_chat_id ?? t('admin.ipControl.fields.chatPlaceholder')}
                    onBlur={(event) => {
                      const value = event.target.value.trim() || null;
                      if (value !== (data.chat_id ?? null)) {
                        saveMutation.mutate({ chat_id: value });
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-dark-600 bg-dark-900 px-3 py-2 text-dark-100"
                  />
                  <span className="mt-1 block text-xs text-dark-500">
                    {t('admin.ipControl.fields.chatHint')}
                  </span>
                </label>
                <label className="text-sm text-dark-300">
                  {t('admin.ipControl.fields.topicId')}
                  <input
                    type="text"
                    inputMode="numeric"
                    defaultValue={data.topic_id ?? ''}
                    key={`topic-${data.topic_id ?? ''}`}
                    placeholder={
                      data.default_topic_id != null
                        ? String(data.default_topic_id)
                        : t('admin.ipControl.fields.topicPlaceholder')
                    }
                    onBlur={(event) => {
                      const raw = event.target.value.trim();
                      const next = raw === '' ? null : Number(raw);
                      if (raw !== '' && Number.isNaN(next)) return;
                      const current = data.topic_id ?? null;
                      if (next !== current) {
                        saveMutation.mutate({ topic_id: next });
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-dark-600 bg-dark-900 px-3 py-2 text-dark-100"
                  />
                  <span className="mt-1 block text-xs text-dark-500">
                    {t('admin.ipControl.fields.topicHint')}
                  </span>
                </label>
              </div>
            </div>
          </PermissionGate>

          <div className="rounded-xl border border-dark-700 bg-dark-800">
            <div className="border-b border-dark-700 px-4 py-3">
              <h2 className="text-base font-semibold text-dark-100">
                {t('admin.ipControl.offendersTitle')}
              </h2>
            </div>
            {offenders.length === 0 ? (
              <p className="p-6 text-sm text-dark-400">{t('admin.ipControl.noOffenders')}</p>
            ) : (
              <div className="divide-y divide-dark-700">
                {offenders.map((item) => (
                  <button
                    key={item.panel_user_id}
                    type="button"
                    onClick={() => {
                      if (item.local_user_id) {
                        navigate(`/admin/users/${item.local_user_id}`);
                      }
                    }}
                    className="flex w-full flex-col gap-2 p-4 text-left transition-colors hover:bg-dark-700/40 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div>
                      <div className="font-medium text-dark-100">
                        <OffenderName item={item} unknown={t('admin.ipControl.unknownUser')} />
                      </div>
                      <div className="mt-1 text-xs text-dark-400">
                        Panel #{item.panel_user_id}
                        {item.device_count > 0 &&
                          ` · ${t('admin.ipControl.devices', { count: item.device_count })}`}
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <div className="text-sm font-semibold text-error-400">
                        {t('admin.ipControl.uniqueIps', { count: item.unique_ip_count })}
                        {(item.address_count ?? item.ips.length) > item.unique_ip_count &&
                          ` · ${t('admin.ipControl.addresses', { count: item.address_count ?? item.ips.length })}`}
                      </div>
                      <div className="mt-1 max-w-xl font-mono text-xs text-dark-400">
                        {item.ips.slice(0, 6).join(', ')}
                        {item.ips.length > 6 ? ` +${item.ips.length - 6}` : ''}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
