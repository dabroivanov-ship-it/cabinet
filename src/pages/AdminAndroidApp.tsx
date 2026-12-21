import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminAndroidAppApi, type AndroidAppInfo } from '../api/adminAndroidApp';
import { useToast } from '../components/Toast';
import { usePlatform } from '../platform/hooks/usePlatform';
import { getApiErrorMessage } from '../utils/api-error';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`;
}

const inputClass =
  'mt-2 w-full rounded-xl border border-dark-700 bg-dark-900/60 px-4 py-2.5 text-sm text-dark-100 outline-none transition-colors placeholder:text-dark-500 focus:border-accent-500';

export default function AdminAndroidApp() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { capabilities } = usePlatform();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const { data: info, isLoading } = useQuery({
    queryKey: ['admin-android-app'],
    queryFn: adminAndroidAppApi.getInfo,
    staleTime: 30000,
  });

  useEffect(() => {
    if (info?.version) setVersion((prev) => prev || info.version);
  }, [info]);

  const uploadMutation = useMutation({
    mutationFn: ({ apk, ver }: { apk: File; ver: string }) =>
      adminAndroidAppApi.uploadApk(apk, ver, (percent) => setUploadProgress(percent)),
    onMutate: () => setUploadProgress(0),
    onSuccess: (data: AndroidAppInfo) => {
      queryClient.setQueryData(['admin-android-app'], data);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadProgress(null);
      showToast({ type: 'success', message: t('admin.androidApp.uploaded') });
    },
    onError: (err) => {
      setUploadProgress(null);
      showToast({
        type: 'error',
        message: getApiErrorMessage(err, t('admin.androidApp.uploadError')),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: adminAndroidAppApi.deleteApk,
    onSuccess: (data: AndroidAppInfo) => {
      queryClient.setQueryData(['admin-android-app'], data);
      setFile(null);
      setVersion('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      showToast({ type: 'success', message: t('admin.androidApp.deleted') });
    },
    onError: (err) => {
      showToast({
        type: 'error',
        message: getApiErrorMessage(err, t('admin.androidApp.deleteError')),
      });
    },
  });

  const downloadUrl = `${window.location.origin}/api/cabinet/android-app/download`;

  const copyDownloadUrl = () => {
    navigator.clipboard
      .writeText(downloadUrl)
      .then(() => showToast({ type: 'success', message: t('admin.androidApp.linkCopied') }))
      .catch(() => showToast({ type: 'error', message: t('admin.androidApp.linkCopyError') }));
  };

  const handleUpload = () => {
    if (!file) {
      showToast({ type: 'warning', message: t('admin.androidApp.chooseFile') });
      return;
    }
    uploadMutation.mutate({ apk: file, ver: version.trim() });
  };

  const handleDelete = () => {
    if (!window.confirm(t('admin.androidApp.deleteConfirm'))) return;
    deleteMutation.mutate();
  };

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
            {t('admin.androidApp.title')}
          </h1>
          <p className="mt-1 text-sm text-dark-400">{t('admin.androidApp.subtitle')}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            {/* Current APK */}
            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="text-sm font-semibold text-dark-100">
                  {t('admin.androidApp.currentTitle')}
                </div>
                {info?.available ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-success-500/30 bg-success-500/10 px-3 py-1 text-xs font-semibold text-success-400">
                    <span className="h-2 w-2 rounded-full bg-success-400" />
                    {t('admin.androidApp.uploadedBadge')}
                  </span>
                ) : (
                  <span className="rounded-full border border-dark-700 bg-dark-800 px-3 py-1 text-xs font-semibold text-dark-400">
                    {t('admin.androidApp.notUploadedBadge')}
                  </span>
                )}
              </div>

              {info?.available ? (
                <div className="space-y-3 text-sm">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-lg font-bold text-dark-50">
                      {info.version || t('admin.androidApp.versionUnset')}
                    </span>
                    <span className="text-dark-400">{info.file_name}</span>
                  </div>
                  <div className="grid gap-2 text-xs text-dark-400 sm:grid-cols-2">
                    <div>
                      {t('admin.androidApp.size')}:{' '}
                      <span className="text-dark-200">{formatBytes(info.size_bytes)}</span>
                    </div>
                    <div>
                      {t('admin.androidApp.uploadedAt')}:{' '}
                      <span className="text-dark-200">
                        {info.uploaded_at ? new Date(info.uploaded_at).toLocaleString() : '—'}
                      </span>
                    </div>
                  </div>
                  {info.sha256 && (
                    <div className="truncate font-mono text-2xs text-dark-500" title={info.sha256}>
                      SHA-256: {info.sha256}
                    </div>
                  )}
                  <div className="rounded-xl border border-dark-700 bg-dark-900/50 p-3">
                    <div className="mb-1 text-2xs font-semibold uppercase tracking-wide text-dark-500">
                      {t('admin.androidApp.downloadLink')}
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="min-w-0 flex-1 truncate text-xs text-accent-400 hover:text-accent-300"
                      >
                        {downloadUrl}
                      </a>
                      <button
                        type="button"
                        onClick={copyDownloadUrl}
                        className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                      >
                        {t('admin.androidApp.copyLink')}
                      </button>
                    </div>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleteMutation.isPending}
                      className="text-xs font-semibold text-error-400 transition-colors hover:text-error-300 disabled:opacity-50"
                    >
                      {deleteMutation.isPending
                        ? t('admin.androidApp.deleting')
                        : t('admin.androidApp.deleteApk')}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-dark-400">{t('admin.androidApp.emptyHint')}</p>
              )}
            </div>

            {/* Upload */}
            <div className="card space-y-4 p-5">
              <div className="text-sm font-semibold text-dark-100">
                {t('admin.androidApp.uploadTitle')}
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-dark-300">
                  {t('admin.androidApp.versionLabel')}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  placeholder="1.0.2"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                />
                <span className="mt-1.5 block text-2xs text-dark-500">
                  {t('admin.androidApp.versionHint')}
                </span>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-dark-300">
                  {t('admin.androidApp.apkFile')}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".apk,application/vnd.android.package-archive"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="mt-2 block w-full cursor-pointer rounded-xl border border-dark-700 bg-dark-900/60 px-4 py-2.5 text-sm text-dark-300 file:mr-3 file:rounded-lg file:border-0 file:bg-dark-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-dark-100 hover:file:bg-dark-600"
                />
                <span className="mt-1.5 block text-2xs text-dark-500">
                  {file
                    ? `${file.name} · ${formatBytes(file.size)}`
                    : t('admin.androidApp.apkHint')}
                </span>
              </label>

              {uploadMutation.isPending && (
                <div className="rounded-xl border border-dark-700 bg-dark-900/50 p-4">
                  <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-dark-200">
                      {t('admin.androidApp.uploading')}
                    </span>
                    <span className="font-mono text-dark-300">
                      {t('admin.androidApp.uploadingProgress', {
                        percent: uploadProgress ?? 0,
                        loaded: formatBytes(
                          Math.round(((file?.size ?? 0) * (uploadProgress ?? 0)) / 100),
                        ),
                        total: formatBytes(file?.size ?? 0),
                      })}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-dark-700">
                    <div
                      className="h-full rounded-full bg-accent-500 transition-[width] duration-200"
                      style={{ width: `${Math.max(2, uploadProgress ?? 0)}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending || !file}
                  className="btn-primary min-w-[180px] px-6 py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploadMutation.isPending
                    ? uploadProgress !== null
                      ? `${t('admin.androidApp.uploading')} ${uploadProgress}%`
                      : t('admin.androidApp.uploading')
                    : t('admin.androidApp.uploadButton')}
                </button>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="space-y-4">
            <div className="card p-5 text-xs leading-relaxed text-dark-400">
              <div className="mb-2 text-xs font-semibold text-dark-200">
                {t('admin.androidApp.howItWorksTitle')}
              </div>
              <p>{t('admin.androidApp.howItWorks')}</p>
              <Link
                to="/admin/mobile-app"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent-400 hover:text-accent-300"
              >
                {t('admin.androidApp.goToUpdateSettings')} →
              </Link>
            </div>
            {info?.available && (
              <div className="card p-5">
                <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-dark-400">
                  {t('admin.androidApp.publicPageTitle')}
                </div>
                <a
                  href="/android"
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-accent-400 hover:text-accent-300"
                >
                  {window.location.origin}/android
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
