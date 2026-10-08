import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { adminRemnawaveApi, type RequestMapResponse } from '../api/adminRemnawave';
import { AdminBackButton } from '../components/admin/AdminBackButton';

function mapNotice(data: RequestMapResponse): 'empty' | 'resolving' | 'lookupFailed' | null {
  if (data.points.length > 0) return null;
  if (data.total_events === 0 || data.lookup_source === 'geolite') return 'empty';
  if (data.lookup_source === 'none') return 'lookupFailed';
  return 'resolving';
}

function dotPosition(latitude: number, longitude: number) {
  return {
    left: `${((longitude + 180) / 360) * 100}%`,
    top: `${((90 - latitude) / 180) * 100}%`,
  };
}

export default function AdminRequestMap() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['remnawave', 'request-map'],
    queryFn: () => adminRemnawaveApi.getRequestMap(30),
  });
  const notice = data ? mapNotice(data) : null;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3">
        <AdminBackButton to="/admin/remnawave" />
        <div>
          <h1 className="text-xl font-semibold text-dark-100">{t('admin.requestMap.title')}</h1>
          <p className="text-sm text-dark-400">{t('admin.requestMap.subtitle')}</p>
        </div>
      </div>

      {isLoading && (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      )}

      {isError && <p className="text-sm text-error-400">{t('admin.requestMap.loadError')}</p>}

      {notice === 'resolving' && (
        <p className="rounded-xl border border-dark-700 bg-dark-800/40 p-4 text-sm text-dark-300">
          {t('admin.requestMap.resolvingOnline')}
        </p>
      )}

      {notice === 'lookupFailed' && (
        <p className="rounded-xl border border-dark-700 bg-dark-800/40 p-4 text-sm text-dark-300">
          {t('admin.requestMap.lookupFailed')}
        </p>
      )}

      {notice === 'empty' && (
        <p className="rounded-xl border border-dark-700 bg-dark-800/40 p-4 text-sm text-dark-300">
          {t('admin.requestMap.empty')}
        </p>
      )}

      {data && data.points.length > 0 && (
        <>
          <div className="relative h-80 overflow-hidden rounded-2xl border border-dark-700 bg-dark-900/70">
            <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,rgba(148,163,184,0.25)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.25)_1px,transparent_1px)] [background-size:12.5%_16.66%]" />
            {data.points.map((point) => (
              <span
                key={`${point.latitude}-${point.longitude}-${point.event_type}`}
                title={`${point.city || point.country || ''} · ${point.count}`}
                className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                  point.event_type === 'connect' ? 'bg-accent-400' : 'bg-warning-400'
                }`}
                style={dotPosition(point.latitude, point.longitude)}
              />
            ))}
          </div>
          <div className="flex gap-4 text-xs text-dark-400">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-accent-400" />
              {t('admin.requestMap.connect')}
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-warning-400" />
              {t('admin.requestMap.subscriptionUpdate')}
            </span>
            <span>{t('admin.requestMap.total', { count: data.total_events })}</span>
          </div>
        </>
      )}
    </div>
  );
}
