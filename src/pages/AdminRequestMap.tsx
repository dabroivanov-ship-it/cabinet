import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { circleMarker, featureGroup, map as createLeafletMap, tileLayer } from 'leaflet';
import 'leaflet/dist/leaflet.css';

import {
  adminRemnawaveApi,
  type RequestMapAsn,
  type RequestMapPoint,
  type RequestMapResponse,
} from '../api/adminRemnawave';
import { AdminBackButton } from '../components/admin/AdminBackButton';

const CONNECT_COLOR = 'rgb(251, 146, 60)';
const UPDATE_COLOR = 'rgb(251, 191, 36)';
const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

function mapNotice(data: RequestMapResponse): 'empty' | 'resolving' | 'lookupFailed' | null {
  if (data.points.length > 0) return null;
  if (data.total_events === 0 || data.lookup_source === 'geolite') return 'empty';
  if (data.lookup_source === 'none') return 'lookupFailed';
  return 'resolving';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cssColor(variable: string, fallback: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return raw ? `rgb(${raw})` : fallback;
}

function placeLabel(point: RequestMapPoint): string {
  const city = point.city?.trim() ?? '';
  const country = point.country?.trim() ?? '';
  if (city && country && city.toLowerCase() !== country.toLowerCase()) {
    return `${city}, ${country}`;
  }
  return city || country;
}

function isMappable(point: RequestMapPoint): boolean {
  return (
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    point.latitude >= -90 &&
    point.latitude <= 90 &&
    point.longitude >= -180 &&
    point.longitude <= 180
  );
}

function displayLatLng(point: RequestMapPoint, seen: Map<string, number>): [number, number] {
  const key = `${point.latitude.toFixed(4)}:${point.longitude.toFixed(4)}`;
  const index = seen.get(key) ?? 0;
  seen.set(key, index + 1);
  if (index === 0) return [point.latitude, point.longitude];
  const angle = (index * 2 * Math.PI) / 5;
  const delta = 0.04;
  return [point.latitude + Math.sin(angle) * delta, point.longitude + Math.cos(angle) * delta];
}

function RequestPointsMap({ points }: { points: RequestMapPoint[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const connectLabel = t('admin.requestMap.connect');
    const updateLabel = t('admin.requestMap.subscriptionUpdate');
    const connectColor = cssColor('--color-accent-400', CONNECT_COLOR);
    const updateColor = cssColor('--color-warning-400', UPDATE_COLOR);
    const seen = new Map<string, number>();
    let disposed = false;

    const markers = points.filter(isMappable).map((point) => {
      const isConnect = point.event_type === 'connect';
      const place = placeLabel(point);
      const lines = [
        ...(place ? [place] : []),
        isConnect ? connectLabel : updateLabel,
        t('admin.requestMap.total', { count: point.count }),
      ];
      const popup = lines
        .map((line, index) => {
          const safe = escapeHtml(line);
          return place && index === 0 ? `<strong>${safe}</strong>` : safe;
        })
        .join('<br>');

      return circleMarker(displayLatLng(point, seen), {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: isConnect ? connectColor : updateColor,
        fillOpacity: 0.95,
      })
        .bindTooltip(escapeHtml(lines.join(' · ')), { direction: 'top' })
        .bindPopup(popup);
    });

    const map = createLeafletMap(container);
    tileLayer(OSM_TILES, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const group = featureGroup(markers).addTo(map);

    const fit = () => {
      if (disposed) return;
      map.invalidateSize();
      if (markers.length === 0) {
        map.setView([20, 0], 2);
        return;
      }
      map.fitBounds(group.getBounds().pad(0.25), {
        padding: [28, 28],
        maxZoom: 8,
        animate: false,
      });
    };

    map.whenReady(fit);
    const frame = requestAnimationFrame(fit);
    const observer = new ResizeObserver(() => {
      if (!disposed) map.invalidateSize();
    });
    observer.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      map.remove();
    };
  }, [points, t]);

  return (
    <div className="admin-request-map relative z-0 h-[28rem] overflow-hidden rounded-2xl border border-dark-700 bg-dark-900/70">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}

function RequestAsnList({ items }: { items: RequestMapAsn[] }) {
  const { t } = useTranslation();
  if (items.length === 0) return null;

  return (
    <div className="rounded-2xl border border-dark-700 bg-dark-900/70 p-4">
      <h2 className="text-sm font-medium text-dark-100">{t('admin.requestMap.topAsns')}</h2>
      <ul className="mt-3 divide-y divide-dark-700/80">
        {items.map((item) => (
          <li key={item.asn} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 truncate text-dark-100">
              <span className="font-medium">AS{item.asn}</span>
              {item.name ? <span className="text-dark-400"> {item.name}</span> : null}
            </span>
            <span className="shrink-0 text-dark-400">{item.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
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
          <div
            className={
              (data.top_asns?.length ?? 0) > 0
                ? 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'
                : undefined
            }
          >
            <RequestPointsMap points={data.points} />
            <RequestAsnList items={data.top_asns ?? []} />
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

      {data && data.points.length === 0 && <RequestAsnList items={data.top_asns ?? []} />}
    </div>
  );
}
