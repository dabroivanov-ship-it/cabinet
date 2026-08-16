import apiClient from './client';
import type { AnimationConfig } from '@/components/ui/backgrounds/types';
import { DEFAULT_ANIMATION_CONFIG } from '@/components/ui/backgrounds/types';

export type { AnimationConfig };

export interface BrandingInfo {
  name: string;
  logo_url: string | null;
  logo_letter: string;
  has_custom_logo: boolean;
}

export interface AnimationEnabled {
  enabled: boolean;
}

export interface FullscreenEnabled {
  enabled: boolean;
}

export interface EmailAuthEnabled {
  enabled: boolean;
  verification_enabled?: boolean;
}

export interface GiftEnabled {
  enabled: boolean;
}

export interface LegalPageContent {
  kicker: string;
  title: string;
  title_highlight: string;
  lead: string;
  updated: string;
  html: string;
  meta_title: string;
  meta_description: string;
}

export interface RoutersEnabled {
  enabled: boolean;
}

export interface TelegramWidgetConfig {
  bot_username: string;
  size: 'large' | 'medium' | 'small';
  radius: number;
  userpic: boolean;
  request_access: boolean;
  oidc_enabled: boolean;
  oidc_client_id: string;
}

export interface OfflineConvGoal {
  name: string;
  event_id: string;
  dedup: string;
}

export interface AnalyticsCounters {
  yandex_metrika_id: string;
  google_ads_id: string;
  google_ads_label: string;
  offline_conv_enabled?: boolean;
  offline_conv_counter_id?: string;
  offline_conv_measurement_secret_masked?: string;
  offline_conv_has_secret?: boolean;
  offline_conv_dl?: string;
  offline_conv_dt?: string;
  offline_conv_currency?: string;
  offline_conv_start_prefix?: string;
  offline_conv_goals?: OfflineConvGoal[];
}

export type AnalyticsCountersUpdate = Partial<
  Omit<
    AnalyticsCounters,
    'offline_conv_measurement_secret_masked' | 'offline_conv_has_secret' | 'offline_conv_goals'
  >
> & {
  offline_conv_measurement_secret?: string;
};

const BRANDING_CACHE_KEY = 'cabinet_branding';
const LOGO_PRELOADED_KEY = 'cabinet_logo_preloaded';

// In-memory blob URL cache to avoid exposing backend URL
let _logoBlobUrl: string | null = null;

// Check if logo was already preloaded in this session
export const isLogoPreloaded = (): boolean => {
  try {
    if (_logoBlobUrl) return true;
    const cached = getCachedBranding();
    if (!cached?.has_custom_logo || !cached?.logo_url) {
      return false;
    }
    const preloaded = sessionStorage.getItem(LOGO_PRELOADED_KEY);
    // sessionStorage may survive reloads while in-memory blob URL does not.
    // Treat logo as "preloaded" only when we actually have a blob URL ready.
    return preloaded === cached.logo_url && !!_logoBlobUrl;
  } catch {
    return false;
  }
};

// Get cached branding from sessionStorage
export const getCachedBranding = (): BrandingInfo | null => {
  try {
    const cached = sessionStorage.getItem(BRANDING_CACHE_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
    // One-time migration: move stale localStorage value to sessionStorage
    const legacy = localStorage.getItem(BRANDING_CACHE_KEY);
    if (legacy) {
      localStorage.removeItem(BRANDING_CACHE_KEY);
      sessionStorage.setItem(BRANDING_CACHE_KEY, legacy);
      return JSON.parse(legacy);
    }
  } catch {
    // storage not available or invalid JSON
  }
  return null;
};

// Update branding cache in sessionStorage
export const setCachedBranding = (branding: BrandingInfo) => {
  try {
    sessionStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify(branding));
  } catch {}
};

// Preload logo image as blob to hide backend URL
export const preloadLogo = async (branding: BrandingInfo): Promise<void> => {
  if (!branding.has_custom_logo || !branding.logo_url) {
    return;
  }

  // Check if already preloaded in this session
  if (_logoBlobUrl) {
    return;
  }

  const preloaded = sessionStorage.getItem(LOGO_PRELOADED_KEY);
  if (preloaded === branding.logo_url && _logoBlobUrl) {
    return;
  }

  try {
    const logoUrl = `${import.meta.env.VITE_API_URL || ''}${branding.logo_url}`;
    // The backend logo URL is stable, so bypass the browser HTTP cache after
    // an administrator replaces the image.
    const response = await fetch(logoUrl, { cache: 'no-store' });
    if (!response.ok) return;

    const blob = await response.blob();
    // Revoke previous blob URL if exists
    if (_logoBlobUrl) {
      URL.revokeObjectURL(_logoBlobUrl);
    }
    _logoBlobUrl = URL.createObjectURL(blob);
    sessionStorage.setItem(LOGO_PRELOADED_KEY, branding.logo_url);
  } catch {
    // Fetch failed, logo will use letter fallback
  }
};

// Get the blob URL for the logo (safe, doesn't expose backend)
export const getLogoBlobUrl = (): string | null => _logoBlobUrl;

// Initialize logo preload from cache on page load
export const initLogoPreload = () => {
  const cached = getCachedBranding();
  if (cached) {
    preloadLogo(cached);
  }
};

export const brandingApi = {
  // Get current branding (public, no auth required)
  getBranding: async (): Promise<BrandingInfo> => {
    const response = await apiClient.get<BrandingInfo>('/cabinet/branding');
    return response.data;
  },

  // Update project name (admin only)
  updateName: async (name: string): Promise<BrandingInfo> => {
    const response = await apiClient.put<BrandingInfo>('/cabinet/branding/name', { name });
    return response.data;
  },

  // Upload custom logo (admin only)
  uploadLogo: async (file: File): Promise<BrandingInfo> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<BrandingInfo>('/cabinet/branding/logo', formData);
    // Invalidate cached blob so it gets re-fetched
    if (_logoBlobUrl) {
      URL.revokeObjectURL(_logoBlobUrl);
      _logoBlobUrl = null;
    }
    sessionStorage.removeItem(LOGO_PRELOADED_KEY);
    return response.data;
  },

  // Delete custom logo (admin only)
  deleteLogo: async (): Promise<BrandingInfo> => {
    const response = await apiClient.delete<BrandingInfo>('/cabinet/branding/logo');
    if (_logoBlobUrl) {
      URL.revokeObjectURL(_logoBlobUrl);
      _logoBlobUrl = null;
    }
    sessionStorage.removeItem(LOGO_PRELOADED_KEY);
    return response.data;
  },

  // Get logo URL as blob (hides backend URL from DOM)
  getLogoUrl: (_branding: BrandingInfo): string | null => {
    return _logoBlobUrl;
  },

  // Get animation enabled (public, no auth required)
  getAnimationEnabled: async (): Promise<AnimationEnabled> => {
    const response = await apiClient.get<AnimationEnabled>('/cabinet/branding/animation');
    return response.data;
  },

  // Update animation enabled (admin only)
  updateAnimationEnabled: async (enabled: boolean): Promise<AnimationEnabled> => {
    const response = await apiClient.patch<AnimationEnabled>('/cabinet/branding/animation', {
      enabled,
    });
    return response.data;
  },

  // Get animation config (public, no auth required)
  getAnimationConfig: async (): Promise<AnimationConfig> => {
    try {
      const response = await apiClient.get<AnimationConfig>('/cabinet/branding/animation-config');
      return response.data;
    } catch {
      return DEFAULT_ANIMATION_CONFIG;
    }
  },

  // Update animation config (admin only, partial update)
  updateAnimationConfig: async (config: Partial<AnimationConfig>): Promise<AnimationConfig> => {
    const response = await apiClient.patch<AnimationConfig>(
      '/cabinet/branding/animation-config',
      config,
    );
    return response.data;
  },

  // Get fullscreen enabled (public, no auth required)
  getFullscreenEnabled: async (): Promise<FullscreenEnabled> => {
    try {
      const response = await apiClient.get<FullscreenEnabled>('/cabinet/branding/fullscreen');
      return response.data;
    } catch {
      // If endpoint doesn't exist, default to disabled
      return { enabled: false };
    }
  },

  // Update fullscreen enabled (admin only)
  updateFullscreenEnabled: async (enabled: boolean): Promise<FullscreenEnabled> => {
    const response = await apiClient.patch<FullscreenEnabled>('/cabinet/branding/fullscreen', {
      enabled,
    });
    return response.data;
  },

  // Get email auth enabled (public, no auth required)
  getEmailAuthEnabled: async (): Promise<EmailAuthEnabled> => {
    try {
      const response = await apiClient.get<EmailAuthEnabled>('/cabinet/branding/email-auth');
      return response.data;
    } catch {
      // If endpoint doesn't exist, default to enabled
      return { enabled: true };
    }
  },

  // Update email auth enabled (admin only)
  updateEmailAuthEnabled: async (enabled: boolean): Promise<EmailAuthEnabled> => {
    const response = await apiClient.patch<EmailAuthEnabled>('/cabinet/branding/email-auth', {
      enabled,
    });
    return response.data;
  },

  // Get gift enabled (public, no auth required)
  getGiftEnabled: async (): Promise<GiftEnabled> => {
    try {
      const response = await apiClient.get<GiftEnabled>('/cabinet/branding/gift-enabled');
      return response.data;
    } catch {
      return { enabled: false };
    }
  },

  // Update gift enabled (admin only)
  updateGiftEnabled: async (enabled: boolean): Promise<GiftEnabled> => {
    const response = await apiClient.patch<GiftEnabled>('/cabinet/branding/gift-enabled', {
      enabled,
    });
    return response.data;
  },

  // Get routers shop enabled (public, no auth required)
  getRoutersEnabled: async (): Promise<RoutersEnabled> => {
    try {
      const response = await apiClient.get<RoutersEnabled>('/cabinet/branding/routers-enabled');
      return response.data;
    } catch {
      return { enabled: true };
    }
  },

  // Update routers shop enabled (admin only)
  updateRoutersEnabled: async (enabled: boolean): Promise<RoutersEnabled> => {
    const response = await apiClient.patch<RoutersEnabled>('/cabinet/branding/routers-enabled', {
      enabled,
    });
    return response.data;
  },

  getGuidesEnabled: async (): Promise<{ enabled: boolean }> => {
    try {
      const response = await apiClient.get<{ enabled: boolean }>('/cabinet/branding/guides-enabled');
      return response.data;
    } catch {
      return { enabled: true };
    }
  },

  updateGuidesEnabled: async (enabled: boolean): Promise<{ enabled: boolean }> => {
    const response = await apiClient.patch<{ enabled: boolean }>('/cabinet/branding/guides-enabled', {
      enabled,
    });
    return response.data;
  },

  getServerStatusEnabled: async (): Promise<{ enabled: boolean }> => {
    try {
      const response = await apiClient.get<{ enabled: boolean }>(
        '/cabinet/branding/server-status-enabled',
      );
      return response.data;
    } catch {
      return { enabled: true };
    }
  },

  updateServerStatusEnabled: async (enabled: boolean): Promise<{ enabled: boolean }> => {
    const response = await apiClient.patch<{ enabled: boolean }>(
      '/cabinet/branding/server-status-enabled',
      { enabled },
    );
    return response.data;
  },

  getSiteFeatures: async (): Promise<{
    guides_enabled: boolean;
    server_status_enabled: boolean;
    routers_enabled: boolean;
    recommended_apps_enabled: boolean;
  }> => {
    try {
      const response = await apiClient.get<{
        guides_enabled: boolean;
        server_status_enabled: boolean;
        routers_enabled: boolean;
        recommended_apps_enabled: boolean;
      }>('/cabinet/branding/site-features');
      return response.data;
    } catch {
      return {
        guides_enabled: true,
        server_status_enabled: true,
        routers_enabled: true,
        recommended_apps_enabled: true,
      };
    }
  },

  getHomeRecommendedApps: async (): Promise<{
    enabled: boolean;
    apps: string[];
    happ_links: Record<string, string>;
  }> => {
    try {
      const response = await apiClient.get<{
        enabled: boolean;
        apps: string[];
        happ_links: Record<string, string>;
      }>('/cabinet/branding/home-recommended-apps');
      return response.data;
    } catch {
      return { enabled: true, apps: ['incy'], happ_links: {} };
    }
  },

  updateHomeRecommendedApps: async (data: {
    enabled?: boolean;
    apps?: string[];
  }): Promise<{
    enabled: boolean;
    apps: string[];
    happ_links: Record<string, string>;
  }> => {
    const response = await apiClient.put('/cabinet/branding/home-recommended-apps', data);
    return response.data;
  },

  getHomeFaq: async (): Promise<{
    title: string;
    subtitle: string;
    items: Array<{ question: string; answer: string }>;
  }> => {
    const response = await apiClient.get<{
      title: string;
      subtitle: string;
      items: Array<{ question: string; answer: string }>;
    }>('/cabinet/branding/home-faq');
    return response.data;
  },

  updateHomeFaq: async (data: {
    title?: string;
    subtitle?: string;
    items?: Array<{ question: string; answer: string }>;
  }): Promise<{
    title: string;
    subtitle: string;
    items: Array<{ question: string; answer: string }>;
  }> => {
    const response = await apiClient.put('/cabinet/branding/home-faq', data);
    return response.data;
  },

  getHomeHero: async (): Promise<{ badge: string }> => {
    const response = await apiClient.get<{ badge: string }>('/cabinet/branding/home-hero');
    return response.data;
  },

  updateHomeHero: async (data: { badge: string }): Promise<{ badge: string }> => {
    const response = await apiClient.put('/cabinet/branding/home-hero', data);
    return response.data;
  },

  getHomeWhy: async (): Promise<{
    title: string;
    cards: Array<{ title: string; text: string }>;
    stats: Array<{ value: string; label: string }>;
  }> => {
    const response = await apiClient.get('/cabinet/branding/home-why');
    return response.data;
  },

  updateHomeWhy: async (data: {
    title: string;
    cards: Array<{ title: string; text: string }>;
    stats: Array<{ value: string; label: string }>;
  }): Promise<{
    title: string;
    cards: Array<{ title: string; text: string }>;
    stats: Array<{ value: string; label: string }>;
  }> => {
    const response = await apiClient.put('/cabinet/branding/home-why', data);
    return response.data;
  },

  getLegalPage: async (slug: 'privacy' | 'offer'): Promise<LegalPageContent> => {
    const response = await apiClient.get<LegalPageContent>(`/cabinet/branding/legal/${slug}`);
    return response.data;
  },

  updateLegalPage: async (
    slug: 'privacy' | 'offer',
    data: LegalPageContent,
  ): Promise<LegalPageContent> => {
    const response = await apiClient.put<LegalPageContent>(`/cabinet/branding/legal/${slug}`, data);
    return response.data;
  },

  // Get analytics counters (public, no auth required)
  getAnalyticsCounters: async (): Promise<AnalyticsCounters> => {
    try {
      const response = await apiClient.get<AnalyticsCounters>('/cabinet/branding/analytics');
      return response.data;
    } catch {
      return {
        yandex_metrika_id: '',
        google_ads_id: '',
        google_ads_label: '',
        offline_conv_enabled: false,
        offline_conv_counter_id: '',
        offline_conv_measurement_secret_masked: '',
        offline_conv_has_secret: false,
        offline_conv_goals: [],
      };
    }
  },

  // Get Telegram widget config (public, no auth required)
  getTelegramWidgetConfig: async (): Promise<TelegramWidgetConfig> => {
    try {
      const response = await apiClient.get<TelegramWidgetConfig>(
        '/cabinet/branding/telegram-widget',
      );
      return response.data;
    } catch {
      return {
        bot_username: import.meta.env.VITE_TELEGRAM_BOT_USERNAME || '',
        size: 'large',
        radius: 8,
        userpic: true,
        request_access: true,
        oidc_enabled: false,
        oidc_client_id: '',
      };
    }
  },

  // Update analytics counters (admin only)
  updateAnalyticsCounters: async (data: AnalyticsCountersUpdate): Promise<AnalyticsCounters> => {
    const response = await apiClient.patch<AnalyticsCounters>('/cabinet/branding/analytics', data);
    return response.data;
  },

  // Store Yandex Metrika ClientID for the authenticated cabinet user
  storeYandexCid: async (cid: string): Promise<void> => {
    await apiClient.post('/cabinet/branding/analytics/yandex-cid', { cid });
  },
};
