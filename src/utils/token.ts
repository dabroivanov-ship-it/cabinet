import axios from 'axios';
import { getSafeLocalStorage, getSafeSessionStorage } from './safeStorage';

const TOKEN_KEYS = {
  ACCESS: 'access_token',
  REFRESH: 'refresh_token',
  USER: 'user',
  TELEGRAM_INIT: 'telegram_init_data',
} as const;

interface JWTPayload {
  exp?: number;
  iat?: number;
  sub?: string;
  [key: string]: unknown;
}

export function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const payload = parts[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string | null, bufferSeconds = 30): boolean {
  if (!token) return true;

  const payload = decodeJWT(token);
  if (!payload?.exp) return true;

  const now = Math.floor(Date.now() / 1000);
  return payload.exp <= now + bufferSeconds;
}

export function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  return !isTokenExpired(token);
}

const sessionStorageSafe = () => getSafeSessionStorage();
const localStorageSafe = () => getSafeLocalStorage();

export const tokenStorage = {
  getAccessToken(): string | null {
    return sessionStorageSafe().getItem(TOKEN_KEYS.ACCESS);
  },

  getRefreshToken(): string | null {
    return sessionStorageSafe().getItem(TOKEN_KEYS.REFRESH);
  },

  setTokens(accessToken: string, refreshToken: string): void {
    const session = sessionStorageSafe();
    const local = localStorageSafe();
    session.setItem(TOKEN_KEYS.ACCESS, accessToken);
    session.setItem(TOKEN_KEYS.REFRESH, refreshToken);
    local.removeItem(TOKEN_KEYS.REFRESH);
    local.removeItem(TOKEN_KEYS.ACCESS);
  },

  setAccessToken(accessToken: string): void {
    sessionStorageSafe().setItem(TOKEN_KEYS.ACCESS, accessToken);
  },

  clearTokens(): void {
    const session = sessionStorageSafe();
    const local = localStorageSafe();
    session.removeItem(TOKEN_KEYS.ACCESS);
    session.removeItem(TOKEN_KEYS.REFRESH);
    session.removeItem(TOKEN_KEYS.USER);
    local.removeItem(TOKEN_KEYS.ACCESS);
    local.removeItem(TOKEN_KEYS.REFRESH);
    local.removeItem(TOKEN_KEYS.USER);
  },

  migrateFromLocalStorage(): void {
    const session = sessionStorageSafe();
    const local = localStorageSafe();
    const legacyRefresh = local.getItem(TOKEN_KEYS.REFRESH);
    const legacyAccess = local.getItem(TOKEN_KEYS.ACCESS);
    if (legacyRefresh && !session.getItem(TOKEN_KEYS.REFRESH)) {
      session.setItem(TOKEN_KEYS.REFRESH, legacyRefresh);
    }
    if (legacyAccess && !session.getItem(TOKEN_KEYS.ACCESS)) {
      session.setItem(TOKEN_KEYS.ACCESS, legacyAccess);
    }
    local.removeItem(TOKEN_KEYS.REFRESH);
    local.removeItem(TOKEN_KEYS.ACCESS);
  },

  getTelegramInitData(): string | null {
    return sessionStorageSafe().getItem(TOKEN_KEYS.TELEGRAM_INIT);
  },

  setTelegramInitData(data: string): void {
    sessionStorageSafe().setItem(TOKEN_KEYS.TELEGRAM_INIT, data);
  },
};

function extractTelegramUserId(initData: string): string | null {
  try {
    const params = new URLSearchParams(initData);
    const userJson = params.get('user');
    if (!userJson) return null;
    const user = JSON.parse(userJson);
    return user.id != null ? String(user.id) : null;
  } catch {
    return null;
  }
}

const TG_USER_ID_KEY = 'tg_user_id';

export function clearStaleSessionIfNeeded(freshInitData: string | null): void {
  if (!freshInitData) return;

  const session = sessionStorageSafe();
  const local = localStorageSafe();
  const currentTgUserId = extractTelegramUserId(freshInitData);
  const storedTgUserId = local.getItem(TG_USER_ID_KEY);

  if (storedTgUserId && currentTgUserId && storedTgUserId !== currentTgUserId) {
    session.removeItem(TOKEN_KEYS.ACCESS);
    session.removeItem(TOKEN_KEYS.REFRESH);
    session.removeItem(TOKEN_KEYS.USER);
    local.removeItem(TOKEN_KEYS.REFRESH);
    local.removeItem('cabinet-auth');
  }

  if (currentTgUserId) {
    local.setItem(TG_USER_ID_KEY, currentTgUserId);
  }

  session.setItem(TOKEN_KEYS.TELEGRAM_INIT, freshInitData);
  local.removeItem(TOKEN_KEYS.TELEGRAM_INIT);
}

class TokenRefreshManager {
  private isRefreshing = false;
  private refreshPromise: Promise<string | null> | null = null;
  private subscribers: ((token: string | null) => void)[] = [];
  private refreshEndpoint = '/api/cabinet/auth/refresh';

  setRefreshEndpoint(endpoint: string): void {
    this.refreshEndpoint = endpoint;
  }

  async refreshAccessToken(): Promise<string | null> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) {
      return null;
    }

    this.isRefreshing = true;
    this.refreshPromise = this.doRefresh(refreshToken);

    try {
      const result = await this.refreshPromise;
      this.notifySubscribers(result);
      return result;
    } finally {
      this.isRefreshing = false;
      this.refreshPromise = null;
    }
  }

  // Uses plain axios (not apiClient) to avoid circular dependency
  private async doRefresh(refreshToken: string): Promise<string | null> {
    try {
      const response = await axios.post<{ access_token?: string; refresh_token?: string }>(
        this.refreshEndpoint,
        { refresh_token: refreshToken },
        { headers: { 'Content-Type': 'application/json' } },
      );

      const newAccessToken = response.data.access_token;
      const newRefreshToken = response.data.refresh_token;

      if (newAccessToken) {
        if (newRefreshToken) {
          tokenStorage.setTokens(newAccessToken, newRefreshToken);
        } else {
          tokenStorage.setAccessToken(newAccessToken);
        }
        return newAccessToken;
      }

      return null;
    } catch {
      return null;
    }
  }

  subscribe(callback: (token: string | null) => void): () => void {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter((cb) => cb !== callback);
    };
  }

  private notifySubscribers(token: string | null): void {
    this.subscribers.forEach((cb) => cb(token));
    this.subscribers = [];
  }

  get isRefreshInProgress(): boolean {
    return this.isRefreshing;
  }

  async waitForRefresh(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }
    return tokenStorage.getAccessToken();
  }
}

export const tokenRefreshManager = new TokenRefreshManager();

const RETURN_URL_KEY = 'auth_return_url';

export function saveReturnUrl(): void {
  if (typeof window === 'undefined') return;
  const currentPath = window.location.pathname + window.location.search;
  if (currentPath && currentPath !== '/login') {
    sessionStorageSafe().setItem(RETURN_URL_KEY, currentPath);
  }
}

export function getAndClearReturnUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const session = sessionStorageSafe();
  const url = session.getItem(RETURN_URL_KEY);
  session.removeItem(RETURN_URL_KEY);
  return url;
}

export function safeRedirectToLogin(): void {
  if (typeof window !== 'undefined') {
    // Guard: don't redirect if already on /login to prevent infinite reload loops
    if (window.location.pathname === '/login') return;
    saveReturnUrl();
    window.location.href = '/login';
  }
}

export function isValidRedirectUrl(url: string): boolean {
  if (!url) return false;

  if (url.startsWith('/') && !url.startsWith('//')) {
    return true;
  }

  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}
