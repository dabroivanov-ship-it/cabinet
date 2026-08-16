import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';

import {
  brandingApi,
  getCachedBranding,
  setCachedBranding,
  preloadLogo,
} from '@/api/branding';
import { useAuthStore } from '@/store/auth';
import { cn } from '@/lib/utils';
import { usePlatform } from '@/platform';
import BrandLogo from '@/components/BrandLogo';
import {
  SubscriptionIcon,
  WalletIcon,
  UsersIcon,
  ChatIcon,
  InfoIcon,
  CogIcon,
  GamepadIcon,
  ClipboardIcon,
  GiftIcon,
  RouterIcon,
  LogoutIcon,
} from './icons';

const FALLBACK_NAME = import.meta.env.VITE_APP_NAME || 'Cabinet';
const FALLBACK_LOGO = import.meta.env.VITE_APP_LOGO || 'V';

interface DesktopSidebarProps {
  isAdmin?: boolean;
  referralEnabled?: boolean;
  hasContests?: boolean;
  hasPolls?: boolean;
  giftEnabled?: boolean;
  routersEnabled?: boolean;
}

export function DesktopSidebar({
  isAdmin,
  referralEnabled,
  hasContests,
  hasPolls,
  giftEnabled,
  routersEnabled,
}: DesktopSidebarProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const logout = useAuthStore((state) => state.logout);
  const { haptic } = usePlatform();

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
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const appName = branding ? branding.name : FALLBACK_NAME;
  const logoLetter = branding?.logo_letter || FALLBACK_LOGO;
  const hasCustomLogo = branding?.has_custom_logo || false;
  const logoUrl = branding ? brandingApi.getLogoUrl(branding) : null;

  const isActive = (path: string) => location.pathname.startsWith(path);
  const isAdminActive = () => location.pathname.startsWith('/admin');

  const navItems = [
    { path: '/subscriptions', label: t('nav.subscription'), icon: SubscriptionIcon },
    { path: '/balance', label: t('nav.balance'), icon: WalletIcon },
    { path: '/support', label: t('nav.support'), icon: ChatIcon },
    ...(referralEnabled ? [{ path: '/referral', label: t('nav.referral'), icon: UsersIcon }] : []),
    ...(giftEnabled ? [{ path: '/gift', label: t('nav.gift'), icon: GiftIcon }] : []),
    ...(routersEnabled ? [{ path: '/routers', label: t('nav.routers'), icon: RouterIcon }] : []),
    { path: '/info', label: t('nav.info'), icon: InfoIcon },
    ...(hasContests ? [{ path: '/contests', label: t('nav.contests'), icon: GamepadIcon }] : []),
    ...(hasPolls ? [{ path: '/polls', label: t('nav.polls'), icon: ClipboardIcon }] : []),
  ];

  const handleNavClick = () => {
    haptic.impact('light');
  };

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-60 flex-col border-r border-dark-700/30 bg-dark-950/80 backdrop-blur-linear lg:flex">
      <div className="flex h-16 items-center gap-3 border-b border-dark-700/30 px-4">
        <Link to="/" className="flex items-center gap-3" onClick={handleNavClick}>
          <BrandLogo
            appName={appName}
            logoLetter={logoLetter}
            hasCustomLogo={hasCustomLogo}
            logoUrl={logoUrl}
            className="h-10 w-10 flex-shrink-0 text-lg"
          />
          {appName && (
            <span className="whitespace-nowrap text-base font-semibold text-dark-100">
              {appName}
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            onClick={handleNavClick}
            className={cn(
              'relative flex items-center gap-3 rounded-linear px-3 py-2.5 text-sm font-medium transition-all duration-200',
              isActive(item.path)
                ? 'bg-accent-500/10 text-accent-400'
                : 'text-dark-400 hover:bg-dark-800/50 hover:text-dark-100',
            )}
          >
            {isActive(item.path) && (
              <motion.div
                layoutId="sidebar-active-indicator"
                className="absolute left-0 h-8 w-0.5 rounded-r-full bg-accent-400"
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            )}
            <item.icon className="h-5 w-5 shrink-0" />
            <span>{item.label}</span>
          </Link>
        ))}

        {isAdmin && (
          <>
            <div className="my-3 h-px bg-dark-700/30" />
            <Link
              to="/admin"
              onClick={handleNavClick}
              className={cn(
                'flex items-center gap-3 rounded-linear px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isAdminActive()
                  ? 'bg-warning-500/10 text-warning-400'
                  : 'text-warning-500/70 hover:bg-warning-500/10 hover:text-warning-400',
              )}
            >
              <CogIcon className="h-5 w-5 shrink-0" />
              <span>{t('admin.nav.title')}</span>
            </Link>
          </>
        )}
      </nav>

      <div className="border-t border-dark-700/30 p-3">
        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            logout();
          }}
          className="flex w-full items-center gap-3 rounded-linear px-3 py-2.5 text-sm text-dark-400 transition-all duration-200 hover:bg-error-500/10 hover:text-error-400"
        >
          <LogoutIcon className="h-5 w-5 shrink-0" />
          <span>{t('nav.logout')}</span>
        </button>
      </div>
    </aside>
  );
}
