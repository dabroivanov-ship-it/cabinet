import { useMemo, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';

import { serverStatusApi, type ServerStatusItem } from '../../api/serverStatus';
import { checkRateLimit, getRateLimitResetTime, RATE_LIMIT_KEYS } from '../../utils/rateLimit';

function pingColorClass(ping: number): string {
  if (ping < 100) return 'text-success-400';
  if (ping < 250) return 'text-warning-400';
  return 'text-error-400';
}

function ServerRow({ server }: { server: ServerStatusItem }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-dark-700/50 bg-dark-800/40 px-3 py-3 sm:px-4">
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

      <span className="min-w-0 flex-1 truncate text-sm font-medium text-dark-100">{server.name}</span>

      {server.is_online ? (
        <div className="flex shrink-0 items-center gap-2">
          {server.ping_ms != null && (
            <span className={`hidden text-sm font-semibold tabular-nums sm:inline ${pingColorClass(server.ping_ms)}`}>
              {server.ping_ms} мс
            </span>
          )}
          <span className="rounded-full bg-success-500/15 px-2.5 py-0.5 text-xs font-medium text-success-400">
            Online
          </span>
        </div>
      ) : (
        <span className="shrink-0 rounded-full bg-error-500/15 px-2.5 py-0.5 text-xs font-medium text-error-400">
          Offline
        </span>
      )}
    </div>
  );
}

type MarketingServerStatusProps = {
  /** Compact block for homepage bottom; full page uses default heading layout */
  compact?: boolean;
  id?: string;
};

export function MarketingServerStatus({ compact = false, id = 'server-status' }: MarketingServerStatusProps) {
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['server-status', 'public'],
    queryFn: serverStatusApi.getPublicStatus,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const handleRefresh = useCallback(() => {
    setRateLimitError(null);
    if (!checkRateLimit(RATE_LIMIT_KEYS.SERVER_STATUS_REFRESH, 3, 30_000)) {
      setRateLimitError(`Слишком частые запросы. Подождите ${getRateLimitResetTime(RATE_LIMIT_KEYS.SERVER_STATUS_REFRESH)} сек.`);
      return;
    }
    void refetch();
  }, [refetch]);

  const updatedAtLabel = useMemo(() => {
    if (!data?.updated_at) return null;
    const parsed = new Date(data.updated_at);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }, [data?.updated_at]);

  const content = (() => {
    if (isLoading) {
      return (
        <div className="flex justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      );
    }

    if (isError) {
      return (
        <div className="bento-card py-8 text-center text-sm text-dark-400">
          Не удалось загрузить статус серверов
        </div>
      );
    }

    if (!data || !data.enabled || data.servers.length === 0) {
      return (
        <div className="bento-card py-8 text-center text-sm text-dark-400">Серверы временно недоступны</div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="bento-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div>
            <p className="text-sm font-semibold text-dark-100">
              Онлайн {data.online} из {data.total}
            </p>
            {updatedAtLabel && <p className="mt-0.5 text-xs text-dark-500">Обновлено: {updatedAtLabel}</p>}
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
            Обновить
          </button>
        </div>

        {rateLimitError && (
          <p className="text-center text-sm text-warning-400">{rateLimitError}</p>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {data.servers.map((server) => (
            <ServerRow key={server.id} server={server} />
          ))}
        </div>
      </div>
    );
  })();

  return (
    <section id={id} className={`mx-auto max-w-6xl px-4 sm:px-6 ${compact ? 'pb-20 pt-8' : 'py-14 sm:py-16'}`}>
      <div className={`text-center ${compact ? 'mb-6' : 'mb-8 sm:mb-10'}`}>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-accent-400">Инфраструктура</p>
        <h2 className="font-display text-2xl font-bold text-dark-50 sm:text-3xl">Статус серверов</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-dark-400">
          Актуальная доступность наших серверов в реальном времени
        </p>
      </div>
      {content}
    </section>
  );
}
