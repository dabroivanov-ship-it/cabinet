import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { brandingApi } from '../../api/branding';
import { Toggle } from './Toggle';
import {
  DEFAULT_HOME_RECOMMENDED_APPS,
  HOME_APP_PROVIDER_OPTIONS,
  type HomeAppProviderId,
} from '../../pages/marketing/homeRecommendedApps';

/** Core product toggles: email auth, gift, routers, guides, server status, home apps. */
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

  const { data: recommendedApps } = useQuery({
    queryKey: ['home-recommended-apps'],
    queryFn: brandingApi.getHomeRecommendedApps,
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

  const updateRecommendedAppsMutation = useMutation({
    mutationFn: (data: { enabled?: boolean; apps?: string[] }) =>
      brandingApi.updateHomeRecommendedApps(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['home-recommended-apps'] });
      queryClient.invalidateQueries({ queryKey: ['site-features'] });
    },
  });

  const appsEnabled = recommendedApps?.enabled ?? DEFAULT_HOME_RECOMMENDED_APPS.enabled;
  const selectedApps = (recommendedApps?.apps ?? DEFAULT_HOME_RECOMMENDED_APPS.apps) as HomeAppProviderId[];

  const toggleApp = (appId: HomeAppProviderId) => {
    const next = selectedApps.includes(appId)
      ? selectedApps.filter((id) => id !== appId)
      : [...selectedApps, appId];
    if (next.length === 0) return;
    updateRecommendedAppsMutation.mutate({ apps: next });
  };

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

          <div className="rounded-xl bg-dark-700/30 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="font-medium text-dark-100">
                  {t('admin.settings.recommendedAppsEnabled')}
                </span>
                <p className="text-sm text-dark-400">
                  {t('admin.settings.recommendedAppsEnabledDesc')}
                </p>
              </div>
              <Toggle
                checked={appsEnabled}
                onChange={() => updateRecommendedAppsMutation.mutate({ enabled: !appsEnabled })}
                disabled={updateRecommendedAppsMutation.isPending}
              />
            </div>

            {appsEnabled && (
              <div className="mt-4 border-t border-dark-600/50 pt-4">
                <p className="mb-3 text-sm font-medium text-dark-200">
                  {t('admin.settings.recommendedAppsSelect')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {HOME_APP_PROVIDER_OPTIONS.map((option) => {
                    const active = selectedApps.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => toggleApp(option.id)}
                        disabled={
                          updateRecommendedAppsMutation.isPending ||
                          (active && selectedApps.length === 1)
                        }
                        className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'border-accent-500/50 bg-accent-500/15 text-accent-300'
                            : 'border-dark-600 bg-dark-800/60 text-dark-400 hover:border-dark-500 hover:text-dark-200'
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        {option.name}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-dark-500">
                  {t('admin.settings.recommendedAppsSelectHint')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
