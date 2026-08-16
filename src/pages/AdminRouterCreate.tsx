import { useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  routersApi,
  RouterProductDetail,
  RouterProductCreateRequest,
  RouterProductUpdateRequest,
} from '../api/routers';
import { AdminBackButton } from '../components/admin';

const PlusIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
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

interface TariffFormItem {
  id?: number;
  name: string;
  description: string;
  priceRubles: number | '';
  is_active: boolean;
}

export default function AdminRouterCreate() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const isEdit = !!id;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [tariffs, setTariffs] = useState<TariffFormItem[]>([]);

  const { isLoading: isLoadingRouter } = useQuery({
    queryKey: ['admin-router', id],
    queryFn: () => routersApi.getRouter(Number(id)),
    enabled: isEdit,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    select: useCallback((data: RouterProductDetail) => {
      setName(data.name);
      setDescription(data.description || '');
      setImageUrl(data.image_url || '');
      setIsActive(data.is_active);
      setTariffs(
        data.tariffs.map((tariff) => ({
          id: tariff.id,
          name: tariff.name,
          description: tariff.description || '',
          priceRubles: tariff.price_kopeks / 100,
          is_active: tariff.is_active,
        })),
      );
      return data;
    }, []),
  });

  const createMutation = useMutation({
    mutationFn: routersApi.createRouter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-routers'] });
      navigate('/admin/routers');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ routerId, data }: { routerId: number; data: RouterProductUpdateRequest }) =>
      routersApi.updateRouter(routerId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-routers'] });
      navigate('/admin/routers');
    },
  });

  const addTariff = () => {
    setTariffs([...tariffs, { name: '', description: '', priceRubles: '', is_active: true }]);
  };

  const removeTariff = (index: number) => {
    setTariffs(tariffs.filter((_, i) => i !== index));
  };

  const updateTariff = (
    index: number,
    field: keyof TariffFormItem,
    value: string | number | boolean,
  ) => {
    setTariffs(tariffs.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const buildPayload = () => {
    const validTariffs = tariffs
      .filter((tariff) => tariff.name.trim())
      .map((tariff, index) => ({
        id: tariff.id,
        name: tariff.name.trim(),
        description: tariff.description.trim() || null,
        price_kopeks: Math.round(
          (tariff.priceRubles === '' ? 0 : Number(tariff.priceRubles)) * 100,
        ),
        display_order: index,
        is_active: tariff.is_active,
      }));

    return {
      name: name.trim(),
      description: description.trim() || null,
      image_url: imageUrl.trim() || null,
      is_active: isActive,
      tariffs: validTariffs,
    };
  };

  const handleSubmit = () => {
    const payload = buildPayload();

    if (isEdit) {
      updateMutation.mutate({ routerId: Number(id), data: payload as RouterProductUpdateRequest });
    } else {
      createMutation.mutate(payload as RouterProductCreateRequest);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;
  const isValid = name.trim().length > 0;

  if (isEdit && isLoadingRouter) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <AdminBackButton to="/admin/routers" />
        <div>
          <h1 className="text-xl font-bold text-dark-100">
            {isEdit ? t('admin.routers.editTitle') : t('admin.routers.createTitle')}
          </h1>
          <p className="text-sm text-dark-400">{t('admin.routers.subtitle')}</p>
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-dark-300">
            {t('admin.routers.form.name')}
            <span className="text-error-400">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input w-full"
            placeholder={t('admin.routers.form.namePlaceholder')}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-dark-300">
            {t('admin.routers.form.description')}
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="input w-full resize-y"
            placeholder={t('admin.routers.form.descriptionPlaceholder')}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-dark-300">
            {t('admin.routers.form.imageUrl')}
          </label>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="input w-full"
            placeholder="https://"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-dark-300">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-dark-600"
          />
          {t('admin.routers.form.isActive')}
        </label>
      </div>

      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-dark-100">{t('admin.routers.form.tariffs')}</h2>
          <button
            type="button"
            onClick={addTariff}
            className="flex items-center gap-1 rounded-lg border border-dark-600 px-3 py-1.5 text-sm text-dark-300 transition-colors hover:border-accent-500 hover:text-accent-400"
          >
            <PlusIcon />
            {t('admin.routers.form.addTariff')}
          </button>
        </div>

        {tariffs.length === 0 ? (
          <p className="text-sm text-dark-500">{t('admin.routers.form.noTariffs')}</p>
        ) : (
          <div className="space-y-4">
            {tariffs.map((tariff, index) => (
              <div
                key={tariff.id ?? `new-${index}`}
                className="rounded-lg border border-dark-700 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-dark-300">
                    {t('admin.routers.form.tariffNumber', { number: index + 1 })}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTariff(index)}
                    className="text-dark-400 transition-colors hover:text-error-400"
                  >
                    <TrashIcon />
                  </button>
                </div>
                <div className="space-y-3">
                  <input
                    type="text"
                    value={tariff.name}
                    onChange={(e) => updateTariff(index, 'name', e.target.value)}
                    className="input w-full"
                    placeholder={t('admin.routers.form.tariffNamePlaceholder')}
                  />
                  <textarea
                    value={tariff.description}
                    onChange={(e) => updateTariff(index, 'description', e.target.value)}
                    rows={2}
                    className="input w-full resize-y"
                    placeholder={t('admin.routers.form.tariffDescriptionPlaceholder')}
                  />
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex-1">
                      <label className="mb-1 block text-xs text-dark-500">
                        {t('admin.routers.form.price')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        value={tariff.priceRubles}
                        onChange={(e) =>
                          updateTariff(
                            index,
                            'priceRubles',
                            e.target.value === '' ? '' : Number(e.target.value),
                          )
                        }
                        className="input w-full"
                      />
                    </div>
                    <label className="flex items-center gap-2 pt-5 text-sm text-dark-300">
                      <input
                        type="checkbox"
                        checked={tariff.is_active}
                        onChange={(e) => updateTariff(index, 'is_active', e.target.checked)}
                        className="rounded border-dark-600"
                      />
                      {t('admin.routers.form.tariffActive')}
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleSubmit}
          disabled={!isValid || isLoading}
          className="rounded-lg bg-accent-500 px-6 py-2.5 text-white transition-colors hover:bg-accent-600 disabled:opacity-50"
        >
          {isLoading ? t('common.saving') : t('common.save')}
        </button>
        <button
          onClick={() => navigate('/admin/routers')}
          className="rounded-lg border border-dark-600 px-6 py-2.5 text-dark-300 transition-colors hover:border-dark-500"
        >
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
}
