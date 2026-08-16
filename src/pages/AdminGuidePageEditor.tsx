import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { guidesApi } from '../api/guides';
import { AdminBackButton } from '../components/admin';
import { Toggle } from '../components/admin/Toggle';
import {
  MARKETING_CONTENT,
  MARKETING_DESCRIPTIONS,
  MARKETING_TITLES,
} from '../pages/marketing/contentMap';
import { AdminRichTextEditor } from '../components/admin/AdminRichTextEditor';
import type { MarketingPageId } from '../pages/marketing/pages';

function isMarketingPageId(value: string): value is MarketingPageId {
  return value in MARKETING_CONTENT;
}

export default function AdminGuidePageEditor() {
  const { id } = useParams<{ id: string }>();
  const isCreate = id === 'create' || !id;
  const pageId = isCreate ? null : Number(id);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [title, setTitle] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [content, setContent] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const { data: categories = [] } = useQuery({
    queryKey: ['guide-categories'],
    queryFn: guidesApi.getCategories,
  });

  const { data: page, isLoading } = useQuery({
    queryKey: ['guide-page', pageId],
    queryFn: () => guidesApi.getPage(pageId!),
    enabled: !isCreate && Number.isFinite(pageId),
  });

  useEffect(() => {
    if (!page) return;
    setSlug(page.slug);
    setCategoryId(page.category_id ?? '');
    setTitle(page.title.ru || '');
    setLinkLabel(page.link_label.ru || '');
    setMetaTitle(page.meta_title.ru || '');
    setMetaDescription(page.meta_description.ru || '');
    setContent(page.content.ru || '');
    setIsFeatured(page.is_featured);
    setSortOrder(page.sort_order);
    setIsActive(page.is_active);
  }, [page]);

  const staticDefaults = useMemo(() => {
    if (!slug || !isMarketingPageId(slug)) return null;
    return {
      content: MARKETING_CONTENT[slug],
      title: MARKETING_TITLES[slug],
      description: MARKETING_DESCRIPTIONS[slug],
    };
  }, [slug]);

  const importStatic = () => {
    if (!staticDefaults) return;
    if (!content.trim()) setContent(staticDefaults.content);
    if (!title.trim()) setTitle(staticDefaults.title);
    if (!linkLabel.trim()) setLinkLabel(staticDefaults.title);
    if (!metaTitle.trim()) setMetaTitle(staticDefaults.title);
    if (!metaDescription.trim()) setMetaDescription(staticDefaults.description);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        slug,
        category_id: categoryId === '' ? null : Number(categoryId),
        title: { ru: title },
        link_label: { ru: linkLabel },
        content: { ru: content },
        meta_title: { ru: metaTitle },
        meta_description: { ru: metaDescription },
        is_featured: isFeatured,
        sort_order: sortOrder,
        is_active: isActive,
      };
      if (isCreate) return guidesApi.createPage(payload);
      return guidesApi.updatePage(pageId!, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guide-pages'] });
      navigate('/admin/settings?section=site-content');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => guidesApi.deletePage(pageId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guide-pages'] });
      navigate('/admin/settings?section=site-content');
    },
  });

  if (!isCreate && isLoading) {
    return <div className="p-6 text-dark-400">{t('common.loading', 'Loading...')}</div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <AdminBackButton to="/admin/settings?section=site-content" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">
            {isCreate
              ? t('admin.siteContent.createPage', 'Новая инструкция')
              : t('admin.siteContent.editPage', 'Редактирование инструкции')}
          </h1>
          {!isCreate && slug ? (
            <a
              href={`/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm text-accent-400 hover:text-accent-300"
            >
              /{slug} ↗
            </a>
          ) : null}
        </div>
        {staticDefaults ? (
          <button
            type="button"
            onClick={importStatic}
            className="rounded-xl border border-dark-600 px-4 py-2 text-sm text-dark-200 hover:border-accent-500/40 hover:text-accent-300"
          >
            {t('admin.siteContent.importStatic', 'Подставить текущий HTML')}
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">Slug (URL)</span>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
            placeholder="forkop"
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.category', 'Раздел')}
          </span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          >
            <option value="">{t('admin.siteContent.noCategory', 'Без категории')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.title.ru || cat.slug}
              </option>
            ))}
          </select>
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.pageTitle', 'Заголовок страницы')}
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.linkLabel', 'Текст ссылки в базе знаний')}
          </span>
          <input
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">SEO title</span>
          <input
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.sortOrder', 'Порядок')}
          </span>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block md:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">SEO description</span>
          <textarea
            rows={2}
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-3 text-sm text-dark-200">
          <Toggle checked={isFeatured} onChange={() => setIsFeatured(!isFeatured)} aria-label="featured" />
          {t('admin.siteContent.featuredInCategory', 'Главная ссылка раздела')}
        </label>
        <label className="flex items-center gap-3 text-sm text-dark-200">
          <Toggle checked={isActive} onChange={() => setIsActive(!isActive)} aria-label="active" />
          {t('admin.siteContent.active', 'Опубликовано')}
        </label>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-medium text-dark-400">
          {t('admin.siteContent.pageContent', 'Содержимое страницы')}
        </span>
        <AdminRichTextEditor value={content} onChange={setContent} />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !slug.trim()}
          className="rounded-xl bg-accent-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-400 disabled:opacity-60"
        >
          {t('common.save', 'Сохранить')}
        </button>
        {!isCreate ? (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t('admin.siteContent.confirmDelete', 'Удалить страницу?'))) {
                deleteMutation.mutate();
              }
            }}
            className="rounded-xl border border-error-500/40 px-5 py-2.5 text-sm text-error-400 hover:bg-error-500/10"
          >
            {t('common.delete', 'Удалить')}
          </button>
        ) : null}
        <Link
          to="/admin/settings?section=site-content"
          className="rounded-xl border border-dark-600 px-5 py-2.5 text-sm text-dark-300 hover:text-dark-100"
        >
          {t('common.cancel', 'Отмена')}
        </Link>
      </div>
    </div>
  );
}
