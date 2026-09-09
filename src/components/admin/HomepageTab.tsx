import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { brandingApi } from '../../api/branding';
import { Toggle } from './Toggle';
import { PermissionGate } from '../auth/PermissionGate';
import { DEFAULT_HOME_FAQ } from '../../pages/marketing/homeFaq';
import { DEFAULT_HOME_WHY, type HomeWhyContent } from '../../pages/marketing/homeWhy';
import {
  DEFAULT_HOME_RECOMMENDED_APPS,
  HOME_APP_PROVIDER_OPTIONS,
  type HomeAppProviderId,
} from '../../pages/marketing/homeRecommendedApps';

/** Public homepage (`/`) blocks: hero badge, why, FAQ, recommended apps. */
export function HomepageTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [faqTitle, setFaqTitle] = useState<string | null>(null);
  const [faqSubtitle, setFaqSubtitle] = useState<string | null>(null);
  const [faqItems, setFaqItems] = useState<Array<{ question: string; answer: string }> | null>(
    null,
  );
  const [heroBadge, setHeroBadge] = useState<string | null>(null);
  const [whyTitle, setWhyTitle] = useState<string | null>(null);
  const [whyCards, setWhyCards] = useState<HomeWhyContent['cards'] | null>(null);
  const [whyStats, setWhyStats] = useState<HomeWhyContent['stats'] | null>(null);

  const { data: homeFaq, isLoading: faqLoading } = useQuery({
    queryKey: ['home-faq'],
    queryFn: brandingApi.getHomeFaq,
  });

  const { data: homeHero, isLoading: heroLoading } = useQuery({
    queryKey: ['home-hero'],
    queryFn: brandingApi.getHomeHero,
  });

  const { data: homeWhy, isLoading: whyLoading } = useQuery({
    queryKey: ['home-why'],
    queryFn: brandingApi.getHomeWhy,
  });

  const { data: recommendedApps, isLoading: appsLoading } = useQuery({
    queryKey: ['home-recommended-apps'],
    queryFn: brandingApi.getHomeRecommendedApps,
  });

  const faqMutation = useMutation({
    mutationFn: brandingApi.updateHomeFaq,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['home-faq'] });
      setFaqTitle(null);
      setFaqSubtitle(null);
      setFaqItems(null);
    },
  });

  const heroMutation = useMutation({
    mutationFn: brandingApi.updateHomeHero,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['home-hero'] });
      setHeroBadge(null);
    },
  });

  const whyMutation = useMutation({
    mutationFn: brandingApi.updateHomeWhy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['home-why'] });
      setWhyTitle(null);
      setWhyCards(null);
      setWhyStats(null);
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

  if (faqLoading || heroLoading || whyLoading || appsLoading) {
    return (
      <div className="rounded-2xl border border-dark-700 bg-dark-800/50 p-8 text-center text-dark-400">
        {t('common.loading', 'Loading...')}
      </div>
    );
  }

  const resolvedFaq = homeFaq ?? DEFAULT_HOME_FAQ;
  const editableFaqItems = faqItems ?? resolvedFaq.items;
  const editableFaqTitle = faqTitle ?? resolvedFaq.title;
  const editableFaqSubtitle = faqSubtitle ?? resolvedFaq.subtitle;
  const editableHeroBadge = heroBadge ?? homeHero?.badge ?? '24VPNBRO.RU · Конфиденциальность';
  const resolvedWhy = homeWhy ?? DEFAULT_HOME_WHY;
  const editableWhyTitle = whyTitle ?? resolvedWhy.title;
  const editableWhyCards = whyCards ?? resolvedWhy.cards;
  const editableWhyStats = whyStats ?? resolvedWhy.stats;
  const appsEnabled = recommendedApps?.enabled ?? DEFAULT_HOME_RECOMMENDED_APPS.enabled;
  const selectedApps = (recommendedApps?.apps ??
    DEFAULT_HOME_RECOMMENDED_APPS.apps) as HomeAppProviderId[];

  const toggleApp = (appId: HomeAppProviderId) => {
    const next = selectedApps.includes(appId)
      ? selectedApps.filter((id) => id !== appId)
      : [...selectedApps, appId];
    if (next.length === 0) return;
    updateRecommendedAppsMutation.mutate({ apps: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-dark-400">
          {t(
            'admin.siteContent.homepageIntro',
            'Тексты и блоки публичной главной страницы сайта (/).',
          )}
        </p>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-accent-400 hover:text-accent-300"
        >
          {t('admin.siteContent.openPublic', 'Открыть на сайте')} ↗
        </a>
      </div>

      <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-dark-100">
              {t('admin.siteContent.homeHeroTitle', 'Бейдж на главной')}
            </h3>
            <p className="mt-1 text-sm text-dark-400">
              {t(
                'admin.siteContent.homeHeroDescription',
                'Верхняя плашка над заголовком, например «24VPNBRO.RU · Конфиденциальность».',
              )}
            </p>
          </div>
          <PermissionGate permission="settings:edit">
            <button
              type="button"
              onClick={() => heroMutation.mutate({ badge: editableHeroBadge })}
              disabled={heroMutation.isPending}
              className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm text-white hover:bg-accent-600 disabled:opacity-50"
            >
              {heroMutation.isPending
                ? t('common.saving', 'Сохранение...')
                : t('common.save', 'Сохранить')}
            </button>
          </PermissionGate>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.homeHeroBadge', 'Текст бейджа')}
          </span>
          <input
            value={editableHeroBadge}
            onChange={(e) => setHeroBadge(e.target.value)}
            maxLength={120}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
      </div>

      <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-dark-100">
              {t('admin.siteContent.homeWhyTitle', 'Почему VPN BRO')}
            </h3>
            <p className="mt-1 text-sm text-dark-400">
              {t(
                'admin.siteContent.homeWhyDescription',
                'Заголовок, три карточки и четыре цифры на главной.',
              )}
            </p>
          </div>
          <PermissionGate permission="settings:edit">
            <button
              type="button"
              onClick={() =>
                whyMutation.mutate({
                  title: editableWhyTitle,
                  cards: editableWhyCards,
                  stats: editableWhyStats,
                })
              }
              disabled={whyMutation.isPending}
              className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm text-white hover:bg-accent-600 disabled:opacity-50"
            >
              {whyMutation.isPending
                ? t('common.saving', 'Сохранение...')
                : t('common.save', 'Сохранить')}
            </button>
          </PermissionGate>
        </div>
        <label className="mb-4 block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.homeWhyHeading', 'Заголовок блока')}
          </span>
          <input
            value={editableWhyTitle}
            onChange={(e) => setWhyTitle(e.target.value)}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <div className="mb-4 grid gap-3 md:grid-cols-3">
          {editableWhyCards.map((card, index) => (
            <div key={index} className="space-y-2 rounded-xl border border-dark-700/80 p-3">
              <input
                value={card.title}
                onChange={(e) => {
                  const next = [...editableWhyCards];
                  next[index] = { ...card, title: e.target.value };
                  setWhyCards(next);
                }}
                placeholder={t('admin.siteContent.homeWhyCardTitle', 'Заголовок карточки')}
                className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
              />
              <textarea
                value={card.text}
                onChange={(e) => {
                  const next = [...editableWhyCards];
                  next[index] = { ...card, text: e.target.value };
                  setWhyCards(next);
                }}
                rows={3}
                placeholder={t('admin.siteContent.homeWhyCardText', 'Текст карточки')}
                className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
              />
            </div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {editableWhyStats.map((stat, index) => (
            <div key={index} className="space-y-2 rounded-xl border border-dark-700/80 p-3">
              <input
                value={stat.value}
                onChange={(e) => {
                  const next = [...editableWhyStats];
                  next[index] = { ...stat, value: e.target.value };
                  setWhyStats(next);
                }}
                placeholder={t('admin.siteContent.homeWhyStatValue', 'Цифра')}
                className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
              />
              <input
                value={stat.label}
                onChange={(e) => {
                  const next = [...editableWhyStats];
                  next[index] = { ...stat, label: e.target.value };
                  setWhyStats(next);
                }}
                placeholder={t('admin.siteContent.homeWhyStatLabel', 'Подпись')}
                className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-dark-100">
              {t('admin.siteContent.homeFaqTitle', 'FAQ на главной')}
            </h3>
            <p className="mt-1 text-sm text-dark-400">
              {t(
                'admin.siteContent.homeFaqDescription',
                'Блок «Частые вопросы» на главной странице сайта.',
              )}
            </p>
          </div>
          <PermissionGate permission="settings:edit">
            <button
              type="button"
              onClick={() =>
                faqMutation.mutate({
                  title: editableFaqTitle,
                  subtitle: editableFaqSubtitle,
                  items: editableFaqItems,
                })
              }
              disabled={faqMutation.isPending}
              className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm text-white hover:bg-accent-600 disabled:opacity-50"
            >
              {faqMutation.isPending
                ? t('common.saving', 'Сохранение...')
                : t('common.save', 'Сохранить')}
            </button>
          </PermissionGate>
        </div>

        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-dark-400">
              {t('admin.siteContent.faqHeading', 'Заголовок')}
            </span>
            <input
              value={editableFaqTitle}
              onChange={(e) => setFaqTitle(e.target.value)}
              className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-dark-400">
              {t('admin.siteContent.faqSubtitle', 'Подзаголовок')}
            </span>
            <input
              value={editableFaqSubtitle}
              onChange={(e) => setFaqSubtitle(e.target.value)}
              className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
            />
          </label>
        </div>

        <div className="space-y-3">
          {editableFaqItems.map((item, index) => (
            <div key={index} className="rounded-xl border border-dark-700 bg-dark-900/50 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-dark-500">#{index + 1}</span>
                <button
                  type="button"
                  className="text-xs text-error-400 hover:text-error-300"
                  onClick={() => setFaqItems(editableFaqItems.filter((_, i) => i !== index))}
                >
                  {t('common.delete', 'Удалить')}
                </button>
              </div>
              <input
                value={item.question}
                onChange={(e) => {
                  setFaqItems(
                    editableFaqItems.map((row, i) =>
                      i === index ? { ...row, question: e.target.value } : row,
                    ),
                  );
                }}
                placeholder={t('admin.siteContent.faqQuestion', 'Вопрос')}
                className="mb-2 w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-sm text-dark-100"
              />
              <textarea
                value={item.answer}
                onChange={(e) => {
                  setFaqItems(
                    editableFaqItems.map((row, i) =>
                      i === index ? { ...row, answer: e.target.value } : row,
                    ),
                  );
                }}
                placeholder={t('admin.siteContent.faqAnswer', 'Ответ')}
                rows={3}
                className="w-full rounded-lg border border-dark-700 bg-dark-800 px-3 py-2 text-sm text-dark-100"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setFaqItems([...editableFaqItems, { question: '', answer: '' }])}
          className="mt-3 rounded-lg border border-dark-600 px-3 py-1.5 text-sm text-dark-200 hover:border-accent-500"
        >
          {t('admin.siteContent.addFaqItem', '+ Добавить вопрос')}
        </button>
      </div>

      <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-dark-100">
              {t('admin.settings.recommendedAppsEnabled')}
            </h3>
            <p className="mt-1 text-sm text-dark-400">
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
          <div className="mt-4 border-t border-dark-700/80 pt-4">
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
  );
}
