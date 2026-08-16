const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'access_token',
  'refresh_token',
  'code',
  'state',
  'hash',
  'auth_date',
  'password',
]);

export function stripSensitiveQueryParams(url: string): string {
  try {
    const parsed = new URL(url, window.location.origin);
    for (const key of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.pathname + (parsed.search ? parsed.search : '') + parsed.hash;
  } catch {
    return url.split('?')[0] || url;
  }
}

export function scrubSensitiveUrlFromAddressBar(): void {
  const path = stripSensitiveQueryParams(window.location.href);
  if (path !== window.location.pathname + window.location.search + window.location.hash) {
    window.history.replaceState(window.history.state, '', path);
  }
}
