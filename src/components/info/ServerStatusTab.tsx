import { useMemo, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { serverStatusApi, type ServerStatusItem } from '../../api/serverStatus';
import { checkRateLimit, getRateLimitResetTime, RATE_LIMIT_KEYS } from '../../utils/rateLimit';

function pingColorClass(ping: number): string {
  if (ping < 100) return 'text-success-400';
  if (ping < 250) return 'text-warning-400';
  return 'text-error-400';
}

function ServerRow({ server }: { server: ServerStatusItem }) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-3 rounded-xl border border-dark-700/50 bg-dark-800/50 px-4 py-3 transition-colors hover:border-dark-600">
      <span
        className={`relative flex h-2.5 w-2.5 shrink-0 ${
          server.is_online ? 'text-success-400' : 'text-dark-500'
        }`}
        aria-hidden
      >
        {server.is_online && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400/70" />
        )}
        <span
          className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
            server.is_online ? 'bg-success-400' : 'bg-dark-500'
          }`}
        />
      </span>

      {server.flag && (
        <span className="shrink-0 text-lg leading-none" aria-hidden>
          {server.flag}
        </span>
      )}

      <span className="min-w-0 flex-1 truncate text-sm font-medium text-dark-100">
        {server.name}
      </span>

      {server.is_online ? (
        <div className="flex shrink-0 items-center gap-2">
          {server.ping_ms != null ? (
            <span
              className={`text-sm font-semibold tabular-nums ${pingColorClass(server.ping_ms)}`}
            >
              {server.ping_ms} {t('serverStatus.ms')}
            </span>
          ) : null}
          <span className="rounded-full bg-success-500/15 px-2.5 py-0.5 text-xs font-medium text-success-400">
            {t('serverStatus.online')}
          </span>
        </div>
      ) : (
        <span className="shrink-0 rounded-full bg-error-500/15 px-2.5 py-0.5 text-xs font-medium text-error-400">
          {t('serverStatus.offline')}
        </span>
      )}
    </div>
  );
}

export function ServerStatusTab() {
  const { t } = useTranslation();
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['server-status'],
    queryFn: serverStatusApi.getStatus,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const handleRefresh = useCallback(() => {
    setRateLimitError(null);
    if (!checkRateLimit(RATE_LIMIT_KEYS.SERVER_STATUS_REFRESH, 3, 30_000)) {
      setRateLimitError(
        t('serverStatus.tooManyRequests', {
          seconds: getRateLimitResetTime(RATE_LIMIT_KEYS.SERVER_STATUS_REFRESH),
        }),
      );
      return;
    }
    void refetch();
  }, [refetch, t]);

  const updatedAtLabel = useMemo(() => {
    if (!data?.updated_at) return null;
    const parsed = new Date(data.updated_at);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toLocaleTimeString();
  }, [data?.updated_at]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bento-card py-8 text-center text-dark-400">{t('serverStatus.loadError')}</div>
    );
  }

  if (!data || !data.enabled || data.servers.length === 0) {
    return (
      <div className="bento-card py-8 text-center text-dark-400">{t('serverStatus.noServers')}</div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bento-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/15 text-accent-400">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5.25 14.25h13.5m-13.5 0a3 3 0 01-3-3v-1.5a3 3 0 013-3h13.5a3 3 0 013 3v1.5a3 3 0 01-3 3m-13.5 0v1.5a3 3 0 003 3h7.5a3 3 0 003-3v-1.5m-9 6h6m-3-3v3M6.75 10.5h.008v.008H6.75V10.5z"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-dark-100">
              {t('serverStatus.summary', { online: data.online, total: data.total })}
            </p>
            {updatedAtLabel && (
              <p className="text-xs text-dark-500">
                {t('serverStatus.updatedAt')}: {updatedAtLabel}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isFetching}
          className="flex items-center gap-2 rounded-lg bg-dark-800 px-3 py-2 text-sm text-dark-300 transition-colors hover:bg-dark-700 disabled:opacity-50"
        >
          <svg
            className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
            />
          </svg>
          {t('serverStatus.refresh')}
        </button>
      </div>

      {rateLimitError && (
        <p className="text-center text-sm text-warning-400">{rateLimitError}</p>
      )}

      <div className="space-y-2">
        {data.servers.map((server) => (
          <ServerRow key={server.id} server={server} />
        ))}
      </div>
    </div>
  );
}
