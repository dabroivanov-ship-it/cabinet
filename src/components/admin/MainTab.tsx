import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { brandingApi } from '../../api/branding';
import { Toggle } from './Toggle';

/** Core product toggles: email auth, gift, routers, guides, server status. */
export function MainTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: emailAuthSettings } = useQuery({
    queryKey: ['email-auth-enabled'],
    queryFn: brandingApi.getEmailAuthEnabled,
  });

  const { data: giftSettings } = useQuery({
    queryKey: ['gift-enabled'],
    queryFn: brandingApi.getGiftEnabled,
  });

  const { data: routersSettings } = useQuery({
    queryKey: ['routers-enabled'],
    queryFn: brandingApi.getRoutersEnabled,
  });

  const { data: guidesSettings } = useQuery({
    queryKey: ['guides-enabled'],
    queryFn: brandingApi.getGuidesEnabled,
  });

  const { data: serverStatusSettings } = useQuery({
    queryKey: ['server-status-enabled'],
    queryFn: brandingApi.getServerStatusEnabled,
  });

  const updateEmailAuthMutation = useMutation({
    mutationFn: (enabled: boolean) => brandingApi.updateEmailAuthEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-auth-enabled'] });
    },
  });

  const updateGiftMutation = useMutation({
    mutationFn: (enabled: boolean) => brandingApi.updateGiftEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gift-enabled'] });
    },
  });

  const updateRoutersMutation = useMutation({
    mutationFn: (enabled: boolean) => brandingApi.updateRoutersEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routers-enabled'] });
      queryClient.invalidateQueries({ queryKey: ['site-features'] });
    },
  });

  const updateGuidesMutation = useMutation({
    mutationFn: (enabled: boolean) => brandingApi.updateGuidesEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guides-enabled'] });
      queryClient.invalidateQueries({ queryKey: ['site-features'] });
    },
  });

  const updateServerStatusMutation = useMutation({
    mutationFn: (enabled: boolean) => brandingApi.updateServerStatusEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server-status-enabled'] });
      queryClient.invalidateQueries({ queryKey: ['site-features'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-dark-700/50 bg-dark-800/50 p-6">
        <h3 className="mb-4 text-lg font-semibold text-dark-100">
          {t('admin.settings.interfaceOptions')}
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-dark-700/30 p-4">
            <div>
              <span className="font-medium text-dark-100">{t('admin.settings.emailAuth')}</span>
              <p className="text-sm text-dark-400">{t('admin.settings.emailAuthDesc')}</p>
            </div>
            <Toggle
              checked={emailAuthSettings?.enabled ?? true}
              onChange={() => updateEmailAuthMutation.mutate(!(emailAuthSettings?.enabled ?? true))}
              disabled={updateEmailAuthMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-dark-700/30 p-4">
            <div>
              <span className="font-medium text-dark-100">{t('admin.settings.giftEnabled')}</span>
              <p className="text-sm text-dark-400">{t('admin.settings.giftEnabledDesc')}</p>
            </div>
            <Toggle
              checked={giftSettings?.enabled ?? false}
              onChange={() => updateGiftMutation.mutate(!(giftSettings?.enabled ?? false))}
              disabled={updateGiftMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-dark-700/30 p-4">
            <div>
              <span className="font-medium text-dark-100">{t('admin.settings.routersEnabled')}</span>
              <p className="text-sm text-dark-400">{t('admin.settings.routersEnabledDesc')}</p>
            </div>
            <Toggle
              checked={routersSettings?.enabled ?? true}
              onChange={() => updateRoutersMutation.mutate(!(routersSettings?.enabled ?? true))}
              disabled={updateRoutersMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-dark-700/30 p-4">
            <div>
              <span className="font-medium text-dark-100">{t('admin.settings.guidesEnabled')}</span>
              <p className="text-sm text-dark-400">{t('admin.settings.guidesEnabledDesc')}</p>
            </div>
            <Toggle
              checked={guidesSettings?.enabled ?? true}
              onChange={() => updateGuidesMutation.mutate(!(guidesSettings?.enabled ?? true))}
              disabled={updateGuidesMutation.isPending}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-dark-700/30 p-4">
            <div>
              <span className="font-medium text-dark-100">
                {t('admin.settings.serverStatusEnabled')}
              </span>
              <p className="text-sm text-dark-400">{t('admin.settings.serverStatusEnabledDesc')}</p>
            </div>
            <Toggle
              checked={serverStatusSettings?.enabled ?? true}
              onChange={() =>
                updateServerStatusMutation.mutate(!(serverStatusSettings?.enabled ?? true))
              }
              disabled={updateServerStatusMutation.isPending}
            />
          </div>
        </div>
      </div>

      <p className="text-sm text-dark-400">
        {t(
          'admin.settings.homepageFromMain',
          'Блок рекомендуемых приложений на главной — в разделе',
        )}{' '}
        <Link
          to="/admin/settings?section=content&tab=homepage"
          className="text-accent-400 hover:text-accent-300"
        >
          {t('admin.settings.homepage', 'Главная страница')}
        </Link>
        .
      </p>
    </div>
  );
}
