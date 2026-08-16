import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { routersApi, RouterProductListItem } from '../api/routers';
import { usePlatform } from '../platform/hooks/usePlatform';
import { useCurrency } from '../hooks/useCurrency';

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

const PlusIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const EditIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
    />
  </svg>
);

const TrashIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
    />
  </svg>
);

export default function AdminRouters() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { capabilities } = usePlatform();
  const { formatAmount, currencySymbol } = useCurrency();

  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-routers'],
    queryFn: () => routersApi.getRouters(true),
  });

  const toggleMutation = useMutation({
    mutationFn: routersApi.toggleRouter,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-routers'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: routersApi.deleteRouter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-routers'] });
      setDeleteConfirm(null);
    },
  });

  const formatPrice = (kopeks: number | null) => {
    if (kopeks == null) return '—';
    return `${formatAmount(kopeks / 100)} ${currencySymbol}`;
  };

  const routers = data?.items || [];

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {!capabilities.hasBackButton && (
            <button
              onClick={() => navigate('/admin')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
            >
              <BackIcon />
            </button>
          )}
          <div>
            <h1 className="text-xl font-semibold text-dark-100">{t('admin.routers.title')}</h1>
            <p className="text-sm text-dark-400">{t('admin.routers.subtitle')}</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/admin/routers/create')}
          className="flex items-center justify-center gap-2 rounded-lg bg-accent-500 px-4 py-2 text-white transition-colors hover:bg-accent-600"
        >
          <PlusIcon />
          {t('admin.routers.addRouter')}
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      ) : routers.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-dark-400">{t('admin.routers.noRouters')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {routers.map((router: RouterProductListItem) => (
            <div key={router.id} className="rounded-xl border border-dark-700 bg-dark-800 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <h3 className="font-medium text-dark-100">{router.name}</h3>
                    <span
                      className={`rounded px-2 py-0.5 text-xs ${
                        router.is_active
                          ? 'bg-success-500/20 text-success-400'
                          : 'bg-dark-600 text-dark-400'
                      }`}
                    >
                      {router.is_active ? t('admin.routers.active') : t('admin.routers.inactive')}
                    </span>
                  </div>
                  {router.description && (
                    <p className="mb-2 line-clamp-2 text-sm text-dark-400">{router.description}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs text-dark-500">
                    <span>{t('admin.routers.tariffsCount', { count: router.tariffs_count })}</span>
                    {router.min_price_kopeks != null && (
                      <span>
                        {t('admin.routers.fromPrice', {
                          price: formatPrice(router.min_price_kopeks),
                        })}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => toggleMutation.mutate(router.id)}
                    disabled={toggleMutation.isPending}
                    className="rounded-lg border border-dark-600 px-3 py-1.5 text-xs text-dark-300 transition-colors hover:border-dark-500"
                  >
                    {router.is_active ? t('admin.routers.deactivate') : t('admin.routers.activate')}
                  </button>
                  <button
                    onClick={() => navigate(`/admin/routers/${router.id}/edit`)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-dark-600 text-dark-300 transition-colors hover:border-accent-500 hover:text-accent-400"
                  >
                    <EditIcon />
                  </button>
                  {deleteConfirm === router.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => deleteMutation.mutate(router.id)}
                        disabled={deleteMutation.isPending}
                        className="rounded-lg bg-error-500 px-2 py-1.5 text-xs text-white"
                      >
                        {t('common.confirm')}
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="rounded-lg border border-dark-600 px-2 py-1.5 text-xs text-dark-400"
                      >
                        {t('common.cancel')}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(router.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-dark-600 text-dark-300 transition-colors hover:border-error-500 hover:text-error-400"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
