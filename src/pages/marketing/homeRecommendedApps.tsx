import type { ReactNode } from 'react';

export type HomeAppProviderId = 'incy' | 'happ';

export type HomePlatformId =
  | 'windows'
  | 'macos'
  | 'ios'
  | 'android'
  | 'android_tv'
  | 'apple_tv';

export type HomePlatformCard = {
  id: HomePlatformId;
  name: string;
  href: string;
  icon: ReactNode;
};

export type HomeAppProvider = {
  id: HomeAppProviderId;
  name: string;
  hubUrl: string;
  platforms: HomePlatformCard[];
};

const WindowsIcon = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M3 5.5 10.5 4.4v6.7H3V5.5Zm8.5-1.3L21 3v8.1h-9.5V4.2ZM3 13.1h7.5v6.7L3 18.7v-5.6Zm8.5 0H21V21l-9.5-1.3v-6.6Z" />
  </svg>
);

const AppleIcon = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M16.4 13.1c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8-.7 0-1.8-.8-3-.8-1.5 0-2.9.9-3.7 2.3-1.6 2.7-.4 6.8 1.1 9 .8 1.1 1.7 2.3 2.9 2.2 1.2-.1 1.6-.7 3-.7s1.8.7 3 .7 2-.1 2.9-2.2c1.1-1.4 1.5-2.8 1.5-2.9-.03-.01-2.9-1.1-2.9-4.3ZM14.8 5.7c.6-.8 1.1-1.9.9-3-.9 0-2 .6-2.6 1.3-.6.7-1.1 1.8-.9 2.9 1 .1 2-.5 2.6-1.2Z" />
  </svg>
);

const AndroidIcon = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M17.5 9.2 19 6.7a.5.5 0 0 0-.9-.5l-1.5 2.5a8.4 8.4 0 0 0-9.2 0L5.9 6.2a.5.5 0 1 0-.9.5L6.5 9.2A7.7 7.7 0 0 0 4 15.1v.8c0 .9.7 1.6 1.6 1.6h.8v2a1.5 1.5 0 0 0 3 0v-2h5.2v2a1.5 1.5 0 0 0 3 0v-2h.8c.9 0 1.6-.7 1.6-1.6v-.8c0-2.4-1-4.5-2.5-5.9ZM8.4 13.3a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm7.2 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
  </svg>
);

const TvIcon = (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 18v2" />
  </svg>
);

const INCY_LINKS = {
  appStore: 'https://apps.apple.com/ru/app/incy/id6756943388',
  googlePlay: 'https://play.google.com/store/apps/details?id=llc.itdev.incy',
  windows:
    'https://github.com/INCY-DEV/incy-platforms/releases/latest/download/incy-windows-setup.exe',
  releases: 'https://github.com/INCY-DEV/incy-platforms/releases/latest',
} as const;

/** Official Happ downloads (RU-friendly where available). */
const HAPP_DEFAULT_LINKS = {
  ios: 'https://apps.apple.com/ru/app/happ-proxy-utility/id6783623643',
  android: 'https://play.google.com/store/apps/details?id=com.happproxy',
  macos: 'https://apps.apple.com/ru/app/happ-proxy-utility/id6783623643',
  windows: 'https://github.com/Happ-proxy/happ-desktop/releases/latest/download/setup-Happ.x64.exe',
  android_tv: 'https://play.google.com/store/apps/details?id=com.happproxy',
  apple_tv: 'https://apps.apple.com/us/app/happ-proxy-utility-for-tv/id6748297274',
  hub: 'https://www.happ.su/happ',
} as const;

export const HOME_APP_PROVIDER_OPTIONS: Array<{ id: HomeAppProviderId; name: string }> = [
  { id: 'incy', name: 'Incy' },
  { id: 'happ', name: 'Happ' },
];

export const DEFAULT_HOME_RECOMMENDED_APPS = {
  enabled: true,
  apps: ['incy'] as HomeAppProviderId[],
};

function buildIncy(): HomeAppProvider {
  return {
    id: 'incy',
    name: 'Incy',
    hubUrl: INCY_LINKS.releases,
    platforms: [
      { id: 'windows', name: 'Windows', href: INCY_LINKS.windows, icon: WindowsIcon },
      { id: 'macos', name: 'macOS', href: INCY_LINKS.appStore, icon: AppleIcon },
      { id: 'ios', name: 'iOS', href: INCY_LINKS.appStore, icon: AppleIcon },
      { id: 'android', name: 'Android', href: INCY_LINKS.googlePlay, icon: AndroidIcon },
      { id: 'android_tv', name: 'Android TV', href: INCY_LINKS.googlePlay, icon: TvIcon },
      { id: 'apple_tv', name: 'Apple TV', href: INCY_LINKS.appStore, icon: AppleIcon },
    ],
  };
}

function buildHapp(overrides?: Record<string, string>): HomeAppProvider {
  const ios = overrides?.ios || HAPP_DEFAULT_LINKS.ios;
  const android = overrides?.android || HAPP_DEFAULT_LINKS.android;
  const macos = overrides?.macos || HAPP_DEFAULT_LINKS.macos;
  const windows = overrides?.windows || HAPP_DEFAULT_LINKS.windows;
  return {
    id: 'happ',
    name: 'Happ',
    hubUrl: HAPP_DEFAULT_LINKS.hub,
    platforms: [
      { id: 'windows', name: 'Windows', href: windows, icon: WindowsIcon },
      { id: 'macos', name: 'macOS', href: macos, icon: AppleIcon },
      { id: 'ios', name: 'iOS', href: ios, icon: AppleIcon },
      { id: 'android', name: 'Android', href: android, icon: AndroidIcon },
      { id: 'android_tv', name: 'Android TV', href: overrides?.android || HAPP_DEFAULT_LINKS.android_tv, icon: TvIcon },
      { id: 'apple_tv', name: 'Apple TV', href: HAPP_DEFAULT_LINKS.apple_tv, icon: AppleIcon },
    ],
  };
}

export function resolveHomeRecommendedProviders(
  appIds: string[],
  happLinks?: Record<string, string>,
): HomeAppProvider[] {
  const providers: HomeAppProvider[] = [];
  const seen = new Set<string>();
  for (const raw of appIds) {
    const id = raw.trim().toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === 'incy') providers.push(buildIncy());
    if (id === 'happ') providers.push(buildHapp(happLinks));
  }
  return providers.length > 0 ? providers : [buildIncy()];
}
