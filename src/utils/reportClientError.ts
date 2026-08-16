import apiClient from '../api/client';
import { stripSensitiveQueryParams } from './sanitizeUrl';

type ErrorSource = 'cabinet' | 'admin';

interface ReportOptions {
  source?: ErrorSource;
  level?: 'error' | 'warning';
  component?: string;
  context?: Record<string, unknown>;
}

const reported = new Set<string>();
const MAX_REPORTS_PER_SESSION = 30;

function fingerprint(message: string, stack?: string): string {
  return `${message}::${(stack || '').slice(0, 200)}`;
}

/** Benign errors we should not flood the admin error log with. */
export function isIgnorableClientError(error: unknown): boolean {
  const msg =
    (error instanceof Error ? error.message : String(error ?? '')).trim() ||
    (typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : '');

  if (!msg) return false;

  // Stale JS chunks after deploy — auto-reload handles these.
  if (
    /dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Loading chunk/i.test(msg) ||
    /ChunkLoadError/i.test(msg) ||
    /lazy module missing default export/i.test(msg) ||
    /reading 'default'/i.test(msg) ||
    /reading "default"/i.test(msg) ||
    /reading 'MarketingHtmlRedirect'/i.test(msg)
  ) {
    return true;
  }

  // Telegram Mini App bridge noise (WebView destroyed / outside Telegram).
  if (
    /postEvent/i.test(msg) ||
    /Java object is gone/i.test(msg) ||
    /webkit\.messageHandlers/i.test(msg) ||
    /LaunchParamsRetrieveError/i.test(msg)
  ) {
    return true;
  }

  // Browser autoplay / missing audio device (ticket notification sound).
  if (
    /Failed to start the audio device/i.test(msg) ||
    /AudioContext was not allowed to start/i.test(msg) ||
    /NotAllowedError.*audio/i.test(msg)
  ) {
    return true;
  }

  return false;
}

export function reportClientError(error: unknown, options: ReportOptions = {}): void {
  if (isIgnorableClientError(error)) return;
  if (reported.size >= MAX_REPORTS_PER_SESSION) return;

  const err = error instanceof Error ? error : new Error(String(error));
  const key = fingerprint(err.message, err.stack);
  if (reported.has(key)) return;
  reported.add(key);

  const source: ErrorSource =
    options.source ?? (window.location.pathname.startsWith('/admin') ? 'admin' : 'cabinet');

  void apiClient
    .post('/cabinet/client-errors', {
      source,
      level: options.level ?? 'error',
      message: err.message || 'Unknown error',
      stack_trace: err.stack,
      page_url: stripSensitiveQueryParams(window.location.href),
      component: options.component,
      context: options.context,
    })
    .catch(() => {});
}

function isCrossOriginScriptNoise(event: ErrorEvent): boolean {
  // Browsers sanitize third-party script failures to the generic "Script error."
  // with no stack/error object (see HTML spec / same-origin policy).
  if (event.message === 'Script error.' && !event.error) {
    return true;
  }

  const filename = event.filename || '';
  if (!filename) return false;

  try {
    const origin = window.location.origin;
    if (filename.startsWith(origin)) return false;
    // Known analytics / tag managers loaded on every cabinet page.
    if (/mc\.yandex\.(ru|com|by|kz|ua)/i.test(filename)) return true;
    if (/googletagmanager\.com/i.test(filename)) return true;
    if (/google-analytics\.com/i.test(filename)) return true;
    // Any other cross-origin script — not actionable from our bundle.
    return true;
  } catch {
    return false;
  }
}

export function installGlobalErrorReporting(): void {
  window.addEventListener('error', (event) => {
    if (isCrossOriginScriptNoise(event)) return;
    if (!event.message && !event.error) return;
    if (isIgnorableClientError(event.error ?? event.message)) return;

    reportClientError(event.error ?? new Error(event.message || 'Unknown error'), {
      component: 'window.onerror',
      context: {
        filename: event.filename || undefined,
        lineno: event.lineno || undefined,
        colno: event.colno || undefined,
      },
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isIgnorableClientError(event.reason)) return;
    reportClientError(event.reason, { component: 'unhandledrejection' });
  });
}
