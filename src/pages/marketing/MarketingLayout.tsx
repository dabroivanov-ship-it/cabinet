import { type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { brandingApi, getCachedBranding, preloadLogo, setCachedBranding } from '@/api/branding';
import BrandLogo from '@/components/BrandLogo';
import { usePageSeo } from '@/hooks/usePageSeo';
import { DEFAULT_DESCRIPTION } from '@/utils/seo';

type MarketingLayoutProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  path?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[] | null;
};

export function openCabinetAuth(navigate: ReturnType<typeof useNavigate>) {
  navigate('/login', { state: { from: '/' } });
}

export default function MarketingLayout({
  children,
  title,
  description,
  path,
  jsonLd,
}: MarketingLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: branding } = useQuery({
    queryKey: ['branding'],
    queryFn: async () => {
      const data = await brandingApi.getBranding();
      setCachedBranding(data);
      await preloadLogo(data);
      return data;
    },
    initialData: getCachedBranding() ?? undefined,
    initialDataUpdatedAt: 0,
    staleTime: 60000,
  });

  const { data: siteFeatures } = useQuery({
    queryKey: ['site-features'],
    queryFn: brandingApi.getSiteFeatures,
    staleTime: 60000,
  });

  const showStatus = siteFeatures?.server_status_enabled ?? true;
  const showRouters = siteFeatures?.routers_enabled ?? true;
  const showGuides = siteFeatures?.guides_enabled ?? true;

  const appName = branding?.name || import.meta.env.VITE_APP_NAME || 'VPN BRO';
  const logoLetter = branding?.logo_letter || import.meta.env.VITE_APP_LOGO || 'V';
  const hasCustomLogo = branding?.has_custom_logo || false;
  const logoUrl = branding ? brandingApi.getLogoUrl(branding) : null;

  usePageSeo({
    title: title || `${appName} — VPN и OpenWrt-роутеры`,
    description: description || DEFAULT_DESCRIPTION,
    path: path ?? location.pathname,
    jsonLd,
  });

  return (
    <div className="relative min-h-dvh text-dark-100">
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950" />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent-500/10 via-transparent to-transparent" />
      <div
        aria-hidden
        className="pointer-events-none fixed -left-24 -top-24 h-64 w-64 rounded-full bg-accent-500/20 blur-3xl sm:h-96 sm:w-96"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed -bottom-24 -right-24 h-64 w-64 rounded-full bg-accent-400/15 blur-3xl sm:h-96 sm:w-96"
      />

      <header className="sticky top-0 z-40 border-b border-dark-700/40 bg-dark-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2" aria-label={appName}>
            <BrandLogo
              appName={appName}
              logoLetter={logoLetter}
              hasCustomLogo={hasCustomLogo}
              logoUrl={logoUrl}
              className="h-9 w-9 flex-shrink-0 rounded-xl text-sm shadow-md"
            />
            <span className="truncate font-display text-sm font-bold tracking-wide text-dark-50">
              {appName}
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/android"
              className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-dark-400 transition-colors hover:text-dark-100 sm:inline"
            >
              Android
            </Link>
            {showStatus ? (
              <Link
                to="/server-status"
                className="text-xs font-semibold uppercase tracking-[0.14em] text-dark-400 transition-colors hover:text-dark-100"
              >
                Статус
              </Link>
            ) : null}
            {showRouters ? (
              <Link
                to="/routers"
                className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-dark-400 transition-colors hover:text-dark-100 sm:inline"
              >
                Роутеры
              </Link>
            ) : null}
            {showGuides ? (
              <Link
                to="/guides"
                className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-dark-400 transition-colors hover:text-dark-100 sm:inline"
              >
                Инструкции
              </Link>
            ) : null}
            <button
              type="button"
              className="btn-primary text-xs uppercase tracking-[0.12em]"
              onClick={() => openCabinetAuth(navigate)}
            >
              Войти
            </button>
          </nav>
        </div>
      </header>

      <div className="relative z-10">{children}</div>

      <footer className="relative z-10 border-t border-dark-700/40 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="mb-5 flex flex-wrap justify-center gap-x-6 gap-y-3">
            {showStatus ? (
              <Link
                to="/server-status"
                className="text-[10px] font-bold uppercase tracking-[0.16em] text-dark-400 hover:text-dark-100"
              >
                Статус серверов
              </Link>
            ) : null}
            {showRouters ? (
              <Link
                to="/routers"
                className="text-[10px] font-bold uppercase tracking-[0.16em] text-dark-400 hover:text-dark-100"
              >
                Магазин роутеров
              </Link>
            ) : null}
            {showGuides ? (
              <Link
                to="/guides"
                className="text-[10px] font-bold uppercase tracking-[0.16em] text-dark-400 hover:text-dark-100"
              >
                Инструкции
              </Link>
            ) : null}
            <Link
              to="/android"
              className="text-[10px] font-bold uppercase tracking-[0.16em] text-dark-400 hover:text-dark-100"
            >
              Приложение Android
            </Link>
            <Link
              to="/privacy"
              className="text-[10px] font-bold uppercase tracking-[0.16em] text-dark-400 hover:text-dark-100"
            >
              Конфиденциальность
            </Link>
            <Link
              to="/offer"
              className="text-[10px] font-bold uppercase tracking-[0.16em] text-dark-400 hover:text-dark-100"
            >
              Оферта
            </Link>
            <a
              href="https://t.me/brovless"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-bold uppercase tracking-[0.16em] text-dark-400 hover:text-dark-100"
            >
              Мы в телеграмм
            </a>
          </nav>
          <p className="text-center text-[10px] font-bold uppercase tracking-[0.2em] text-dark-500">
            © 2026 24VPNBRO.RU — Интернет без границ
          </p>
        </div>
      </footer>
    </div>
  );
}
