import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '../platform/hooks/usePlatform';
import { usePermissionStore } from '../store/permissions';
import { RemnawaveIcon } from '../components/icons';

const BackIcon = () => (
  <svg
    className="h-5 w-5 text-dark-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
  </svg>
);

const ChevronIcon = () => (
  <svg className="h-4 w-4 text-dark-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
  </svg>
);

const items = [
  {
    key: 'servers',
    to: '/admin/servers',
    permission: 'servers:read',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v3a2 2 0 01-2 2M5 12a2 2 0 00-2 2v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 00-2-2" />
      </svg>
    ),
  },
  {
    key: 'apps',
    to: '/admin/apps',
    permission: 'apps:read',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 7.5l3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0021 18V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v12a2.25 2.25 0 002.25 2.25z" />
      </svg>
    ),
  },
  {
    key: 'panel',
    to: '/admin/remnawave/panel',
    permission: 'remnawave:read',
    icon: <RemnawaveIcon className="h-6 w-6" />,
  },
  {
    key: 'billing',
    to: '/admin/infra-billing',
    permission: 'infra_billing:read',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z"
        />
      </svg>
    ),
  },
] as const;

export default function AdminRemnawaveHub() {
  const { t } = useTranslation();
  const { capabilities } = usePlatform();
  const hasPermission = usePermissionStore((state) => state.hasPermission);

  const visibleItems = items.filter((item) => hasPermission(item.permission));

  return (
    <div className="animate-fade-in">
      <div className="mb-8 flex items-center gap-3">
        {!capabilities.hasBackButton && (
          <Link
            to="/admin"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
          >
            <BackIcon />
          </Link>
        )}
        <div className="rounded-lg bg-accent-500/20 p-2">
          <RemnawaveIcon className="h-6 w-6 text-accent-400" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-dark-100">{t('admin.remnawaveHub.title')}</h1>
          <p className="text-sm text-dark-400">{t('admin.remnawaveHub.subtitle')}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item) => (
          <Link
            key={item.key}
            to={item.to}
            className="group flex items-center gap-4 rounded-2xl border border-dark-700/60 bg-dark-800/40 p-5 transition-all hover:border-accent-500/40 hover:bg-dark-800/70"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-dark-600/50 bg-dark-900/50 text-accent-400 transition-transform group-hover:scale-105">
              {item.icon}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-medium text-dark-100">{t(`admin.remnawaveHub.items.${item.key}`)}</h2>
              <p className="mt-0.5 text-xs text-dark-500">
                {t(`admin.remnawaveHub.items.${item.key}Desc`)}
              </p>
            </div>
            <ChevronIcon />
          </Link>
        ))}
      </div>
    </div>
  );
}
