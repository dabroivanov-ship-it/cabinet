import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  adminMobileAppApi,
  type AppUpdateSettings,
  type AppUpdateSettingsPayload,
} from '../api/adminMobileApp';
import { Toggle } from '../components/admin/Toggle';
import { useToast } from '../components/Toast';
import { usePlatform } from '../platform/hooks/usePlatform';
import { getApiErrorMessage } from '../utils/api-error';

const EMPTY_FORM: AppUpdateSettingsPayload = {
  enabled: false,
  latest_version: '',
  min_version: '',
  download_url: '',
  title: '',
  message: '',
};

const inputClass =
  'mt-2 w-full rounded-xl border border-dark-700 bg-dark-900/60 px-4 py-2.5 text-sm text-dark-100 outline-none transition-colors placeholder:text-dark-500 focus:border-accent-500';

export default function AdminMobileApp() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { capabilities } = usePlatform();
  const [form, setForm] = useState<AppUpdateSettingsPayload>(EMPTY_FORM);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-mobile-app-update'],
    queryFn: adminMobileAppApi.getSettings,
    staleTime: 30000,
  });

  useEffect(() => {
    if (!settings) return;
    setForm({
      enabled: settings.enabled,
      latest_version: settings.latest_version,
      min_version: settings.min_version,
      download_url: settings.download_url,
      title: settings.title,
      message: settings.message,
    });
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: (payload: AppUpdateSettingsPayload) => adminMobileAppApi.updateSettings(payload),
    onSuccess: (data: AppUpdateSettings) => {
      queryClient.setQueryData(['admin-mobile-app-update'], data);
      showToast({ type: 'success', message: t('admin.mobileApp.saved') });
    },
    onError: (err) => {
      showToast({
        type: 'error',
        message: getApiErrorMessage(err, t('admin.mobileApp.saveError')),
      });
    },
  });

  const update = <K extends keyof AppUpdateSettingsPayload>(
    key: K,
    value: AppUpdateSettingsPayload[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const latestVersion = form.latest_version.trim();
  const minVersion = form.min_version.trim();
  const isForced = minVersion.length > 0 && form.enabled;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        {!capabilities.hasBackButton && (
          <button
            onClick={() => navigate('/admin')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
          >
            <svg
              className="h-5 w-5 text-dark-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold text-dark-50 sm:text-3xl">
            {t('admin.mobileApp.title')}
          </h1>
          <p className="mt-1 text-sm text-dark-400">{t('admin.mobileApp.subtitle')}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Settings form */}
          <div className="space-y-4">
            <div className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-dark-100">
                    {t('admin.mobileApp.enabledLabel')}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-dark-400">
                    {t('admin.mobileApp.enabledHint')}
                  </p>
                </div>
                <Toggle
                  checked={form.enabled}
                  onChange={() => update('enabled', !form.enabled)}
                  aria-label={t('admin.mobileApp.enabledLabel')}
                />
              </div>
            </div>

            <div className="card space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-dark-300">
                    {t('admin.mobileApp.latestVersion')}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    className={inputClass}
                    placeholder="1.0.3"
                    value={form.latest_version}
                    onChange={(e) => update('latest_version', e.target.value)}
                  />
                  <span className="mt-1.5 block text-2xs text-dark-500">
                    {t('admin.mobileApp.latestVersionHint')}
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-dark-300">
                    {t('admin.mobileApp.minVersion')}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    className={inputClass}
                    placeholder="1.0.0"
                    value={form.min_version}
                    onChange={(e) => update('min_version', e.target.value)}
                  />
                  <span className="mt-1.5 block text-2xs text-dark-500">
                    {t('admin.mobileApp.minVersionHint')}
                  </span>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-dark-300">
                  {t('admin.mobileApp.downloadUrl')}
                </span>
                <input
                  type="url"
                  className={inputClass}
                  placeholder="https://vpnbro.pro/download/app.apk"
                  value={form.download_url}
                  onChange={(e) => update('download_url', e.target.value)}
                />
                <span className="mt-1.5 block text-2xs text-dark-500">
                  {t('admin.mobileApp.downloadUrlHint')}
                </span>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-dark-300">
                  {t('admin.mobileApp.notificationTitle')}
                </span>
                <input
                  type="text"
                  className={inputClass}
                  placeholder={t('admin.mobileApp.defaultTitle')}
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-dark-300">
                  {t('admin.mobileApp.message')}
                </span>
                <textarea
                  rows={5}
                  className={`${inputClass} resize-y`}
                  placeholder={t('admin.mobileApp.messagePlaceholder')}
                  value={form.message}
                  onChange={(e) => update('message', e.target.value)}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-dark-500">
                {settings?.updated_at
                  ? `${t('admin.mobileApp.lastUpdated')}: ${new Date(settings.updated_at).toLocaleString()}`
                  : t('admin.mobileApp.neverUpdated')}
              </div>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate(form)}
                className="btn-primary min-w-[160px] px-6 py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saveMutation.isPending ? t('admin.mobileApp.saving') : t('admin.mobileApp.save')}
              </button>
            </div>
          </div>

          {/* Preview */}
          <div className="space-y-4">
            <div className="card p-5">
              <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-dark-400">
                {t('admin.mobileApp.preview')}
              </div>
              <div className="mx-auto w-full max-w-sm rounded-2xl border border-dark-700 bg-dark-800 p-5 shadow-2xl">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-500/15 text-accent-400">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                    />
                  </svg>
                </div>
                <h3 className="mt-3 text-center text-base font-bold text-dark-50">
                  {form.title.trim() || t('admin.mobileApp.defaultTitle')}
                </h3>
                <p className="mt-1 text-center text-xs text-dark-400">
                  {t('admin.mobileApp.versionLine', {
                    current: '1.0.2',
                    latest: latestVersion || '1.0.3',
                  })}
                </p>
                {form.message.trim().length > 0 && (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-dark-200">
                    {form.message.trim()}
                  </p>
                )}
                {form.min_version.trim().length > 0 && (
                  <p className="mt-3 rounded-lg bg-warning-500/10 px-3 py-2 text-xs text-warning-400">
                    {t('admin.mobileApp.forcePreview', { min: form.min_version.trim() })}
                  </p>
                )}
                <div className="mt-4 flex justify-end gap-2">
                  {!isForced && (
                    <button
                      type="button"
                      disabled
                      className="rounded-lg px-3 py-2 text-sm text-dark-400"
                    >
                      {t('admin.mobileApp.later')}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled
                    className="rounded-lg bg-accent-500 px-4 py-2 text-sm font-semibold text-white"
                  >
                    {t('admin.mobileApp.update')}
                  </button>
                </div>
              </div>
            </div>

            <div className="card p-4 text-xs leading-relaxed text-dark-400">
              <div className="mb-2 text-xs font-semibold text-dark-200">
                {t('admin.mobileApp.howItWorksTitle')}
              </div>
              {t('admin.mobileApp.howItWorks')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
