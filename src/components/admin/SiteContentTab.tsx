import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { guidesApi, type GuideCategory, type GuidePageListItem } from '../../api/guides';
import { brandingApi, type LegalPageContent } from '../../api/branding';
import { DEFAULT_LEGAL_PAGES, type LegalPageSlug } from '../../pages/marketing/legalPages';
import { AdminRichTextEditor } from './AdminRichTextEditor';
import { Toggle } from './Toggle';
import { cn } from '../../lib/utils';
import { PermissionGate } from '../auth/PermissionGate';

function resolveLocaleText(map: Record<string, string> | undefined, locale: string): string {
  if (!map) return '';
  return map[locale] || map.ru || map.en || Object.values(map)[0] || '';
}

function LegalPageCard({
  slug,
  heading,
  description,
  saved,
  isSaving,
  onSave,
}: {
  slug: LegalPageSlug;
  heading: string;
  description: string;
  saved: LegalPageContent | undefined;
  isSaving: boolean;
  onSave: (data: LegalPageContent) => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<LegalPageContent | null>(null);
  const value = draft ?? saved ?? DEFAULT_LEGAL_PAGES[slug];

  const patch = (partial: Partial<LegalPageContent>) => {
    setDraft({ ...value, ...partial });
  };

  return (
    <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-dark-100">{heading}</h3>
          <p className="mt-1 text-sm text-dark-400">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={`/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-accent-400 hover:text-accent-300"
          >
            {t('admin.siteContent.openPublic', 'Открыть на сайте')} ↗
          </a>
          <PermissionGate permission="settings:edit">
            <button
              type="button"
              onClick={async () => {
                try {
                  await onSave(value);
                  setDraft(null);
                } catch {
                  /* keep unsaved draft */
                }
              }}
              disabled={isSaving}
              className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm text-white hover:bg-accent-600 disabled:opacity-50"
            >
              {isSaving ? t('common.saving', 'Сохранение...') : t('common.save', 'Сохранить')}
            </button>
          </PermissionGate>
        </div>
      </div>

      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.kicker', 'Бейдж')}
          </span>
          <input
            value={value.kicker}
            onChange={(e) => patch({ kicker: e.target.value })}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.legalUpdated', 'Дата обновления')}
          </span>
          <input
            value={value.updated}
            onChange={(e) => patch({ updated: e.target.value })}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.title', 'Заголовок (первая часть)')}
          </span>
          <input
            value={value.title}
            onChange={(e) => patch({ title: e.target.value })}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.titleHighlight', 'Заголовок (акцент)')}
          </span>
          <input
            value={value.title_highlight}
            onChange={(e) => patch({ title_highlight: e.target.value })}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.description', 'Описание')}
          </span>
          <textarea
            rows={2}
            value={value.lead}
            onChange={(e) => patch({ lead: e.target.value })}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.metaTitle', 'SEO title')}
          </span>
          <input
            value={value.meta_title}
            onChange={(e) => patch({ meta_title: e.target.value })}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.metaDescription', 'SEO description')}
          </span>
          <textarea
            rows={2}
            value={value.meta_description}
            onChange={(e) => patch({ meta_description: e.target.value })}
            className="w-full rounded-lg border border-dark-700 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-medium text-dark-400">
          {t('admin.siteContent.legalBody', 'Текст документа')}
        </span>
        <AdminRichTextEditor
          value={value.html}
          onChange={(html) => patch({ html })}
          minHeightClass="min-h-[240px]"
        />
      </div>
    </div>
  );
}

export function SiteContentTab() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.split('-')[0] || 'ru';
  const queryClient = useQueryClient();
  const [hubDraft, setHubDraft] = useState<Record<string, string>>({});

  const { data: hubSettings, isLoading: hubLoading } = useQuery({
    queryKey: ['guide-hub-settings'],
    queryFn: guidesApi.getHubSettings,
  });

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['guide-categories'],
    queryFn: guidesApi.getCategories,
  });

  const { data: pages = [], isLoading: pagesLoading } = useQuery({
    queryKey: ['guide-pages'],
    queryFn: guidesApi.getPages,
  });

  const { data: legalPrivacy, isLoading: privacyLoading } = useQuery({
    queryKey: ['legal-page', 'privacy'],
    queryFn: () => brandingApi.getLegalPage('privacy'),
  });

  const { data: legalOffer, isLoading: offerLoading } = useQuery({
    queryKey: ['legal-page', 'offer'],
    queryFn: () => brandingApi.getLegalPage('offer'),
  });

  const hubMutation = useMutation({
    mutationFn: guidesApi.updateHubSettings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['guide-hub-settings'] }),
  });

  const privacyMutation = useMutation({
    mutationFn: (data: LegalPageContent) => brandingApi.updateLegalPage('privacy', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['legal-page', 'privacy'] }),
  });

  const offerMutation = useMutation({
    mutationFn: (data: LegalPageContent) => brandingApi.updateLegalPage('offer', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['legal-page', 'offer'] }),
  });

  const togglePageMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      guidesApi.updatePage(id, { is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['guide-pages'] }),
  });

  const pagesByCategory = useMemo(() => {
    const map = new Map<number | 'none', GuidePageListItem[]>();
    for (const page of pages) {
      const key = page.category_id ?? 'none';
      map.set(key, [...(map.get(key) || []), page]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
    }
    return map;
  }, [pages]);

  const getHubField = (field: keyof typeof hubDraft, fallback: Record<string, string> | undefined) =>
    hubDraft[field] ?? resolveLocaleText(fallback, locale);

  const setHubField = (field: string, value: string) => {
    setHubDraft((prev) => ({ ...prev, [field]: value }));
  };

  const saveHub = () => {
    if (!hubSettings) return;
    hubMutation.mutate({
      kicker: { ...hubSettings.kicker, ru: getHubField('kicker', hubSettings.kicker) },
      title: { ...hubSettings.title, ru: getHubField('title', hubSettings.title) },
      title_highlight: {
        ...hubSettings.title_highlight,
        ru: getHubField('title_highlight', hubSettings.title_highlight),
      },
      description: {
        ...hubSettings.description,
        ru: getHubField('description', hubSettings.description),
      },
      meta_title: {
        ...hubSettings.meta_title,
        ru: getHubField('meta_title', hubSettings.meta_title),
      },
      meta_description: {
        ...hubSettings.meta_description,
        ru: getHubField('meta_description', hubSettings.meta_description),
      },
    });
  };

  if (hubLoading || categoriesLoading || pagesLoading || privacyLoading || offerLoading) {
    return (
      <div className="rounded-2xl border border-dark-700 bg-dark-800/50 p-8 text-center text-dark-400">
        {t('common.loading', 'Loading...')}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-4 sm:p-5">
        <p className="text-sm text-dark-300">
          {t(
            'admin.siteContent.homepageMoved',
            'Настройки блоков главной страницы перенесены в раздел «Главная страница».',
          )}
        </p>
        <Link
          to="/admin/settings?section=content&tab=homepage"
          className="mt-2 inline-block text-sm text-accent-400 hover:text-accent-300"
        >
          {t('admin.settings.homepage', 'Главная страница')} →
        </Link>
      </div>

      <LegalPageCard
        slug="privacy"
        heading={t('admin.siteContent.legalPrivacyTitle', 'Конфиденциальность')}
        description={t(
          'admin.siteContent.legalPrivacyDescription',
          'Страница /privacy в футере сайта: заголовок, дата и текст политики.',
        )}
        saved={legalPrivacy}
        isSaving={privacyMutation.isPending}
        onSave={(data) => privacyMutation.mutateAsync(data)}
      />

      <LegalPageCard
        slug="offer"
        heading={t('admin.siteContent.legalOfferTitle', 'Оферта')}
        description={t(
          'admin.siteContent.legalOfferDescription',
          'Страница /offer в футере сайта: заголовок, дата и текст публичной оферты.',
        )}
        saved={legalOffer}
        isSaving={offerMutation.isPending}
        onSave={(data) => offerMutation.mutateAsync(data)}
      />

      <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-dark-100">
              {t('admin.siteContent.hubTitle', 'Центр инструкций (/guides)')}
            </h3>
            <p className="mt-1 text-sm text-dark-400">
              {t(
                'admin.siteContent.hubDescription',
                'Заголовок и SEO главной страницы базы знаний.',
              )}
            </p>
          </div>
          <a
            href="/guides"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-accent-400 hover:text-accent-300"
          >
            {t('admin.siteContent.openPublic', 'Открыть на сайте')} ↗
          </a>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {(
            [
              ['kicker', t('admin.siteContent.kicker', 'Бейдж')],
              ['title', t('admin.siteContent.title', 'Заголовок (первая часть)')],
              ['title_highlight', t('admin.siteContent.titleHighlight', 'Заголовок (акцент)')],
              ['description', t('admin.siteContent.description', 'Описание')],
              ['meta_title', t('admin.siteContent.metaTitle', 'SEO title')],
              ['meta_description', t('admin.siteContent.metaDescription', 'SEO description')],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="block">
              <span className="mb-1.5 block text-xs font-medium text-dark-400">{label}</span>
              {field === 'description' || field === 'meta_description' ? (
                <textarea
                  rows={3}
                  value={getHubField(field, hubSettings?.[field])}
                  onChange={(e) => setHubField(field, e.target.value)}
                  className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
                />
              ) : (
                <input
                  value={getHubField(field, hubSettings?.[field])}
                  onChange={(e) => setHubField(field, e.target.value)}
                  className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
                />
              )}
            </label>
          ))}
        </div>

        <PermissionGate permission="guides:edit">
          <button
            type="button"
            onClick={saveHub}
            disabled={hubMutation.isPending}
            className="mt-4 rounded-xl bg-accent-500 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-400 disabled:opacity-60"
          >
            {t('common.save', 'Сохранить')}
          </button>
        </PermissionGate>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-dark-100">
            {t('admin.siteContent.categoriesTitle', 'Разделы и страницы')}
          </h3>
          <p className="text-sm text-dark-400">
            {t(
              'admin.siteContent.categoriesDescription',
              'Категории на главной базы знаний и ссылки на инструкции.',
            )}
          </p>
        </div>
        <PermissionGate permission="guides:edit">
          <Link
            to="/admin/site-content/pages/create"
            className="rounded-xl bg-accent-500 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-400"
          >
            {t('admin.siteContent.addPage', 'Новая страница')}
          </Link>
        </PermissionGate>
      </div>

      <div className="space-y-4">
        {categories.map((category: GuideCategory) => {
          const categoryPages = pagesByCategory.get(category.id) || [];
          return (
            <section
              key={category.id}
              className="rounded-2xl border border-dark-700 bg-dark-800/40 p-5 sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-dark-100">
                    {resolveLocaleText(category.title, locale)}
                  </h4>
                  <p className="mt-1 text-sm text-dark-400">
                    {resolveLocaleText(category.description, locale)}
                  </p>
                  <p className="mt-1 text-xs text-dark-500">/{category.slug}</p>
                </div>
                <PermissionGate permission="guides:edit">
                  <Link
                    to={`/admin/site-content/categories/${category.id}/edit`}
                    className="text-sm text-accent-400 hover:text-accent-300"
                  >
                    {t('admin.siteContent.editCategory', 'Редактировать раздел')}
                  </Link>
                </PermissionGate>
              </div>

              <div className="space-y-2">
                {categoryPages.length === 0 ? (
                  <p className="text-sm text-dark-500">
                    {t('admin.siteContent.noPages', 'Нет страниц в этом разделе')}
                  </p>
                ) : (
                  categoryPages.map((page) => (
                    <div
                      key={page.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dark-700/80 bg-dark-900/50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/admin/site-content/pages/${page.id}/edit`}
                            className="font-medium text-dark-100 hover:text-accent-300"
                          >
                            {resolveLocaleText(page.link_label, locale) ||
                              resolveLocaleText(page.title, locale)}
                          </Link>
                          {page.is_featured ? (
                            <span className="rounded-full bg-accent-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-300">
                              {t('admin.siteContent.featured', 'Главная ссылка')}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-dark-500">/{page.slug}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <a
                          href={`/${page.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-dark-400 hover:text-accent-300"
                        >
                          ↗
                        </a>
                        <PermissionGate permission="guides:edit">
                          <Toggle
                            checked={page.is_active}
                            onChange={() =>
                              togglePageMutation.mutate({ id: page.id, is_active: !page.is_active })
                            }
                            aria-label={t('admin.siteContent.toggleActive', 'Активна')}
                          />
                        </PermissionGate>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {(pagesByCategory.get('none') || []).length > 0 ? (
        <section className="rounded-2xl border border-warning-500/30 bg-warning-500/5 p-5">
          <h4 className="mb-3 font-semibold text-warning-300">
            {t('admin.siteContent.uncategorized', 'Без категории')}
          </h4>
          <div className="space-y-2">
            {(pagesByCategory.get('none') || []).map((page) => (
              <Link
                key={page.id}
                to={`/admin/site-content/pages/${page.id}/edit`}
                className={cn('block text-sm text-dark-200 hover:text-accent-300')}
              >
                /{page.slug}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
