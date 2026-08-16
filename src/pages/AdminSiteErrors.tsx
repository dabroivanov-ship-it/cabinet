import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { rbacApi, CabinetErrorLogEntry, CabinetErrorLogFilters } from '@/api/rbac';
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

const DownloadIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
    />
  </svg>
);

const ChevronDownIcon = ({ className }: { className?: string }) => (
  <svg
    className={className || 'h-4 w-4'}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);

const PAGE_SIZE_OPTIONS = [20, 50, 100] as const;
const AUTO_REFRESH_INTERVAL = 30_000;

interface FiltersState {
  source: string;
  level: string;
  search: string;
  dateFrom: string;
  dateTo: string;
}

const INITIAL_FILTERS: FiltersState = {
  source: '',
  level: '',
  search: '',
  dateFrom: '',
  dateTo: '',
};

function formatRelativeTime(
  dateString: string,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (diffMin < 1) return t('admin.siteErrors.time.justNow');
  if (diffMin < 60) return t('admin.siteErrors.time.minutesAgo', { count: diffMin });
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return t('admin.siteErrors.time.hoursAgo', { count: diffHour });
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return t('admin.siteErrors.time.daysAgo', { count: diffDay });
  return date.toLocaleDateString();
}

function ErrorCard({
  entry,
  isExpanded,
  onToggle,
}: {
  entry: CabinetErrorLogEntry;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const levelClass =
    entry.level === 'warning' ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400';

  return (
    <div className="rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full flex-col gap-2 p-4 text-left sm:flex-row sm:items-center sm:gap-4"
        aria-expanded={isExpanded}
      >
        <div className="shrink-0 text-sm text-dark-400">
          {formatRelativeTime(entry.created_at, t)}
        </div>
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${levelClass}`}>
          {t(`admin.siteErrors.levels.${entry.level}`, { defaultValue: entry.level })}
        </span>
        <span className="shrink-0 rounded bg-dark-700 px-2 py-0.5 text-xs text-dark-300">
          {t(`admin.siteErrors.sources.${entry.source}`, { defaultValue: entry.source })}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-dark-200">{entry.message}</span>
        {entry.ip_address && (
          <span className="shrink-0 font-mono text-xs text-dark-500">{entry.ip_address}</span>
        )}
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-dark-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
        />
      </button>
      {isExpanded && (
        <div className="space-y-2 border-t border-dark-700 p-4 text-sm text-dark-300">
          {entry.page_url && (
            <p className="break-all">
              <span className="text-dark-500">{t('admin.siteErrors.details.pageUrl')}: </span>
              {entry.page_url}
            </p>
          )}
          {entry.component && (
            <p>
              <span className="text-dark-500">{t('admin.siteErrors.details.component')}: </span>
              {entry.component}
            </p>
          )}
          {(entry.user_first_name || entry.user_email) && (
            <p>
              <span className="text-dark-500">{t('admin.siteErrors.details.user')}: </span>
              {entry.user_first_name || entry.user_email}
            </p>
          )}
          {entry.stack_trace && (
            <pre className="max-h-48 overflow-auto rounded-lg bg-dark-900 p-3 text-xs text-dark-400">
              {entry.stack_trace}
            </pre>
          )}
          {entry.user_agent && (
            <p className="break-all text-xs text-dark-500">{entry.user_agent}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminSiteErrors() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { capabilities } = usePlatform();

  const [filters, setFilters] = useState<FiltersState>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FiltersState>(INITIAL_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const queryClient = useQueryClient();

  const queryParams = useMemo((): CabinetErrorLogFilters => {
    const params: CabinetErrorLogFilters = { limit: pageSize, offset: page * pageSize };
    if (appliedFilters.source) params.source = appliedFilters.source;
    if (appliedFilters.level) params.level = appliedFilters.level;
    if (appliedFilters.search.trim()) params.search = appliedFilters.search.trim();
    if (appliedFilters.dateFrom) params.date_from = appliedFilters.dateFrom;
    if (appliedFilters.dateTo) params.date_to = appliedFilters.dateTo;
    return params;
  }, [appliedFilters, page, pageSize]);

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['admin-site-errors', queryParams],
    queryFn: () => rbacApi.getCabinetErrorLogs(queryParams),
    refetchInterval: autoRefresh ? AUTO_REFRESH_INTERVAL : false,
  });

  const entries = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize) || 1;

  const clearFilters = useMemo((): Omit<CabinetErrorLogFilters, 'offset' | 'limit'> => {
    const params: Omit<CabinetErrorLogFilters, 'offset' | 'limit'> = {};
    if (appliedFilters.source) params.source = appliedFilters.source;
    if (appliedFilters.level) params.level = appliedFilters.level;
    if (appliedFilters.search.trim()) params.search = appliedFilters.search.trim();
    if (appliedFilters.dateFrom) params.date_from = appliedFilters.dateFrom;
    if (appliedFilters.dateTo) params.date_to = appliedFilters.dateTo;
    return params;
  }, [appliedFilters]);

  const hasActiveFilters =
    Boolean(appliedFilters.source) ||
    Boolean(appliedFilters.level) ||
    Boolean(appliedFilters.search.trim()) ||
    Boolean(appliedFilters.dateFrom) ||
    Boolean(appliedFilters.dateTo);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await rbacApi.exportCabinetErrorLogs(queryParams);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `site-errors-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleClear = async () => {
    const message = hasActiveFilters
      ? t('admin.siteErrors.clear.confirmFiltered', { count: total })
      : t('admin.siteErrors.clear.confirmAll', { count: total });
    if (!window.confirm(message)) return;

    setClearing(true);
    try {
      const result = await rbacApi.clearCabinetErrorLogs(clearFilters);
      setPage(0);
      setExpandedIds(new Set());
      await queryClient.invalidateQueries({ queryKey: ['admin-site-errors'] });
      window.alert(t('admin.siteErrors.clear.success', { count: result.deleted }));
    } catch {
      window.alert(t('admin.siteErrors.clear.failed'));
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {!capabilities.hasBackButton && (
          <button
            type="button"
            onClick={() => navigate('/admin/security')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
            aria-label={t('admin.siteErrors.back')}
          >
            <BackIcon />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold text-dark-100">{t('admin.siteErrors.title')}</h1>
          <p className="text-sm text-dark-400">{t('admin.siteErrors.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="btn-secondary px-3 py-2 text-sm"
        >
          {t('admin.siteErrors.refresh')}
        </button>
        <PermissionGate permission="audit_log:export">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || total === 0}
            className="btn-secondary flex items-center gap-2 px-3 py-2 text-sm"
          >
            <DownloadIcon />
            {exporting ? t('admin.siteErrors.exporting') : t('admin.siteErrors.exportCsv')}
          </button>
        </PermissionGate>
        <PermissionGate permission="audit_log:delete">
          <button
            type="button"
            onClick={handleClear}
            disabled={clearing || total === 0}
            className="btn-secondary px-3 py-2 text-sm text-red-400 hover:text-red-300"
          >
            {clearing ? t('admin.siteErrors.clear.clearing') : t('admin.siteErrors.clear.button')}
          </button>
        </PermissionGate>
      </div>

      <div className="mb-4 rounded-xl border border-dark-700 bg-dark-800 p-4">
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className="flex w-full items-center justify-between text-sm font-medium text-dark-200"
        >
          {t('admin.siteErrors.filters.title')}
          <ChevronDownIcon className={filtersOpen ? 'rotate-180' : ''} />
        </button>
        {filtersOpen && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label">{t('admin.siteErrors.filters.source')}</label>
              <select
                value={filters.source}
                onChange={(e) => setFilters((p) => ({ ...p, source: e.target.value }))}
                className="input"
              >
                <option value="">{t('admin.siteErrors.filters.allSources')}</option>
                <option value="cabinet">{t('admin.siteErrors.sources.cabinet')}</option>
                <option value="admin">{t('admin.siteErrors.sources.admin')}</option>
              </select>
            </div>
            <div>
              <label className="label">{t('admin.siteErrors.filters.level')}</label>
              <select
                value={filters.level}
                onChange={(e) => setFilters((p) => ({ ...p, level: e.target.value }))}
                className="input"
              >
                <option value="">{t('admin.siteErrors.filters.allLevels')}</option>
                <option value="error">{t('admin.siteErrors.levels.error')}</option>
                <option value="warning">{t('admin.siteErrors.levels.warning')}</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="label">{t('admin.siteErrors.filters.search')}</label>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                className="input"
                placeholder={t('admin.siteErrors.filters.searchPlaceholder')}
              />
            </div>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="button"
                onClick={() => {
                  setAppliedFilters({ ...filters });
                  setPage(0);
                }}
                className="btn-primary px-4 py-2 text-sm"
              >
                {t('admin.siteErrors.filters.apply')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setAppliedFilters(INITIAL_FILTERS);
                  setPage(0);
                }}
                className="btn-secondary px-4 py-2 text-sm"
              >
                {t('admin.siteErrors.filters.clear')}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-dark-400">
        <span>{t('admin.siteErrors.totalEntries', { count: total })}</span>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="rounded border-dark-600"
          />
          {t('admin.siteErrors.autoRefresh.label')}
        </label>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-20 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <p className="text-error-400">{t('admin.siteErrors.errors.loadFailed')}</p>
      ) : entries.length === 0 ? (
        <p className="text-dark-400">{t('admin.siteErrors.noEntries')}</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <ErrorCard
              key={entry.id}
              entry={entry}
              isExpanded={expandedIds.has(entry.id)}
              onToggle={() =>
                setExpandedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(entry.id)) next.delete(entry.id);
                  else next.add(entry.id);
                  return next;
                })
              }
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
          >
            {t('admin.siteErrors.pagination.previous')}
          </button>
          <span className="text-sm text-dark-400">
            {t('admin.siteErrors.pagination.pageOf', { current: page + 1, total: totalPages })}
          </span>
          <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
          >
            {t('admin.siteErrors.pagination.next')}
          </button>
        </div>
      )}
    </div>
  );
}
