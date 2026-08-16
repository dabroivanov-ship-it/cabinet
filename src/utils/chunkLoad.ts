const CHUNK_RELOAD_KEY = 'chunk_reload_ts';
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

/** Reload once after deploy when a lazy chunk fails to load (stale cache). */
export function reloadOnceOnChunkFailure(): void {
  if (typeof window === 'undefined') return;
  const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
  if (Date.now() - last < CHUNK_RELOAD_COOLDOWN_MS) return;
  sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  window.location.reload();
}

export async function importWithChunkRetry<T>(loader: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await loader();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  reloadOnceOnChunkFailure();
  throw lastError;
}
