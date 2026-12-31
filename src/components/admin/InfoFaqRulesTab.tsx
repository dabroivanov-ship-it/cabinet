import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { infoPagesApi, type LegacyFaqPage } from '../../api/infoPages';
import { usePermissionStore } from '../../store/permissions';
import { AdminRichTextEditor } from './AdminRichTextEditor';
import { Toggle } from './Toggle';

const LOCALES = ['ru', 'en', 'zh', 'fa'] as const;

function LegacyFaqCard({
  page,
  canEdit,
}: {
  page: LegacyFaqPage;
  canEdit: boolean;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);
  const [displayOrder, setDisplayOrder] = useState(page.display_order);
  const [isActive, setIsActive] = useState(page.is_active);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['legacy-faq'] });
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      infoPagesApi.updateLegacyFaqPage(page.id, {
        title: title.trim(),
        content,
        display_order: displayOrder,
        is_active: isActive,
      }),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: () => infoPagesApi.deleteLegacyFaqPage(page.id),
    onSuccess: invalidate,
  });

  return (
    <div className="rounded-xl border border-dark-700 bg-dark-800/50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Toggle
            checked={isActive}
            onChange={() => setIsActive((value) => !value)}
            aria-label={t('admin.infoPages.fields.isActive')}
            disabled={!canEdit}
          />
          <span className="text-xs text-dark-400">
            {t('admin.infoPages.fields.sortOrder')}
          </span>
          <input
            type="number"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
            disabled={!canEdit}
            className="w-20 rounded-lg border border-dark-600 bg-dark-900 px-2 py-1 text-sm text-dark-100 disabled:opacity-60"
          />
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t('admin.content.faqDeleteConfirm', 'Удалить вопрос?'))) {
                deleteMutation.mutate();
              }
            }}
            disabled={deleteMutation.isPending}
            className="rounded-lg px-3 py-1.5 text-sm text-error-400 hover:bg-error-500/10 disabled:opacity-60"
          >
            {t('admin.infoPages.delete', 'Удалить')}
          </button>
        )}
      </div>

      <label className="mb-3 block">
        <span className="mb-1.5 block text-xs font-medium text-dark-400">
          {t('admin.infoPages.fields.title', 'Заголовок')}
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={!canEdit}
          className="w-full rounded-lg border border-dark-600 bg-dark-900 px-3 py-2 text-sm text-dark-100 disabled:opacity-60"
        />
      </label>

      <div>
        <span className="mb-1.5 block text-xs font-medium text-dark-400">
          {t('admin.infoPages.fields.content', 'Содержимое')}
        </span>
        <AdminRichTextEditor
          value={content}
          onChange={setContent}
          minHeightClass="min-h-[140px]"
        />
      </div>

      {canEdit && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !title.trim()}
            className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-600 disabled:opacity-60"
          >
            {saveMutation.isPending
              ? t('common.saving', 'Сохранение...')
              : t('common.save', 'Сохранить')}
          </button>
        </div>
      )}
    </div>
  );
}

function LegacyRulesEditor({
  language,
  canEdit,
}: {
  language: string;
  canEdit: boolean;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    setDraft(null);
  }, [language]);

  const { data, isLoading } = useQuery({
    queryKey: ['legacy-rules', language],
    queryFn: () => infoPagesApi.getLegacyRules(language),
  });

  const saveMutation = useMutation({
    mutationFn: () => infoPagesApi.updateLegacyRules(language, draft ?? data?.content ?? ''),
    onSuccess: (updated) => {
      setDraft(null);
      queryClient.setQueryData(['legacy-rules', language], updated);
    },
  });

  if (isLoading) {
    return <div className="p-4 text-sm text-dark-400">{t('common.loading', 'Загрузка...')}</div>;
  }

  const value = draft ?? data?.content ?? '';

  return (
    <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-dark-100">
            {t('admin.content.rulesTitle', 'Правила сервиса')}
          </h3>
          <p className="mt-1 text-sm text-dark-400">
            {t(
              'admin.content.rulesDescription',
              'Текст вкладки «Правила» в разделе инфо личного кабинета и в боте.',
            )}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !value.trim()}
            className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-600 disabled:opacity-60"
          >
            {saveMutation.isPending
              ? t('common.saving', 'Сохранение...')
              : t('common.save', 'Сохранить')}
          </button>
        )}
      </div>
      <AdminRichTextEditor
        value={value}
        onChange={setDraft}
        minHeightClass="min-h-[220px]"
      />
    </div>
  );
}

export function InfoFaqRulesTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const canEdit = usePermissionStore((state) => state.hasPermission('info_pages:edit'));
  const [language, setLanguage] = useState<string>('ru');

  const { data, isLoading } = useQuery({
    queryKey: ['legacy-faq', language],
    queryFn: () => infoPagesApi.getLegacyFaq(language),
  });

  const toggleEnabledMutation = useMutation({
    mutationFn: (enabled: boolean) =>
      infoPagesApi.updateLegacyFaqSettings(language, enabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['legacy-faq', language] });
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      infoPagesApi.createLegacyFaqPage({
        language,
        title: t('admin.content.newFaqTitle', 'Новый вопрос'),
        content: '',
        is_active: true,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['legacy-faq', language] });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1">
        {LOCALES.map((loc) => (
          <button
            key={loc}
            type="button"
            onClick={() => setLanguage(loc)}
            className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              language === loc
                ? 'bg-accent-500 text-white'
                : 'bg-dark-700 text-dark-300 hover:bg-dark-600 hover:text-dark-100'
            }`}
          >
            {t(`admin.infoPages.locales.${loc}`, loc.toUpperCase())}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-dark-700 bg-dark-800/40 p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-dark-100">
              {t('admin.content.faqTitle', 'FAQ')}
            </h3>
            <p className="mt-1 text-sm text-dark-400">
              {t(
                'admin.content.faqDescription',
                'Вопросы и ответы вкладки «FAQ» в разделе инфо личного кабинета и в боте.',
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-dark-400">
              {t('admin.content.faqEnabled', 'Показывать раздел')}
            </span>
            <Toggle
              checked={data?.enabled ?? true}
              onChange={() => toggleEnabledMutation.mutate(!(data?.enabled ?? true))}
              disabled={!canEdit || toggleEnabledMutation.isPending}
              aria-label={t('admin.content.faqEnabled', 'Показывать раздел')}
            />
            {canEdit && (
              <button
                type="button"
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending}
                className="rounded-lg bg-accent-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-600 disabled:opacity-60"
              >
                {t('admin.infoPages.createFaq', 'Создать FAQ')}
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="p-4 text-sm text-dark-400">{t('common.loading', 'Загрузка...')}</div>
        ) : !data || data.pages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-dark-600 p-6 text-center text-sm text-dark-500">
            {t('admin.content.faqEmpty', 'Вопросов пока нет')}
          </p>
        ) : (
          <div className="space-y-3">
            {data.pages.map((page) => (
              <LegacyFaqCard
                key={`${page.id}-${page.updated_at ?? ''}`}
                page={page}
                canEdit={canEdit}
              />
            ))}
          </div>
        )}
      </div>

      <LegacyRulesEditor language={language} canEdit={canEdit} />
    </div>
  );
}
