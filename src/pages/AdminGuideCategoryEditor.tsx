import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { guidesApi } from '../api/guides';
import { AdminBackButton } from '../components/admin';
import { AdminRichTextEditor } from '../components/admin/AdminRichTextEditor';
import { Toggle } from '../components/admin/Toggle';

export default function AdminGuideCategoryEditor() {
  const { id } = useParams<{ id: string }>();
  const categoryId = Number(id);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [footerHtml, setFooterHtml] = useState('');
  const [icon, setIcon] = useState('openwrt');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const { data: category, isLoading } = useQuery({
    queryKey: ['guide-category', categoryId],
    queryFn: async () => {
      const categories = await guidesApi.getCategories();
      const found = categories.find((c) => c.id === categoryId);
      if (!found) throw new Error('Category not found');
      return found;
    },
    enabled: Number.isFinite(categoryId),
  });

  useEffect(() => {
    if (!category) return;
    setSlug(category.slug);
    setTitle(category.title.ru || '');
    setDescription(category.description.ru || '');
    setFooterHtml(category.footer_html?.ru || '');
    setIcon(category.icon);
    setSortOrder(category.sort_order);
    setIsActive(category.is_active);
  }, [category]);

  const saveMutation = useMutation({
    mutationFn: () =>
      guidesApi.updateCategory(categoryId, {
        slug,
        title: { ru: title },
        description: { ru: description },
        footer_html: footerHtml ? { ru: footerHtml } : null,
        icon,
        sort_order: sortOrder,
        is_active: isActive,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guide-categories'] });
      navigate('/admin/settings?section=content&tab=site-content');
    },
  });

  if (isLoading) {
    return <div className="p-6 text-dark-400">{t('common.loading', 'Loading...')}</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <AdminBackButton to="/admin/settings?section=content&tab=site-content" />

      <h1 className="text-2xl font-bold text-dark-100">
        {t('admin.siteContent.editCategoryTitle', 'Редактирование раздела')}
      </h1>

      <div className="grid gap-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">Slug</span>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.categoryTitle', 'Название раздела')}
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.categoryDescription', 'Описание')}
          </span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          />
        </label>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.categoryFooter', 'Текст внизу карточки')}
          </span>
          <AdminRichTextEditor
            value={footerHtml}
            onChange={setFooterHtml}
            minHeightClass="min-h-[120px]"
          />
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-dark-400">
            {t('admin.siteContent.icon', 'Иконка')}
          </span>
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="w-full rounded-xl border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100"
          >
            <option value="routers">routers</option>
            <option value="vpn">vpn</option>
            <option value="openwrt">openwrt</option>
          </select>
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
        <label className="flex items-center gap-3 text-sm text-dark-200">
          <Toggle checked={isActive} onChange={() => setIsActive(!isActive)} aria-label="active" />
          {t('admin.siteContent.active', 'Опубликовано')}
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="rounded-xl bg-accent-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-400 disabled:opacity-60"
        >
          {t('common.save', 'Сохранить')}
        </button>
        <Link
          to="/admin/settings?section=content&tab=site-content"
          className="rounded-xl border border-dark-600 px-5 py-2.5 text-sm text-dark-300 hover:text-dark-100"
        >
          {t('common.cancel', 'Отмена')}
        </Link>
      </div>
    </div>
  );
}
