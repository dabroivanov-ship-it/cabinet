import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import {
  routerShopApi,
  DeliveryProvider,
  InsufficientFundsError,
  RouterOrderCreateRequest,
} from '../api/routerShop';
import { useCurrency } from '../hooks/useCurrency';
import InsufficientBalancePrompt from '../components/InsufficientBalancePrompt';
import { getApiErrorMessage } from '../utils/api-error';

export default function RouterCheckout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { formatAmount, currencySymbol } = useCurrency();

  const [selectedTariffId, setSelectedTariffId] = useState<number | null>(null);
  const [deliveryProvider, setDeliveryProvider] = useState<DeliveryProvider>('cdek');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [recipientComment, setRecipientComment] = useState('');
  const [insufficientFunds, setInsufficientFunds] = useState<InsufficientFundsError | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: product, isLoading } = useQuery({
    queryKey: ['router-product', id],
    queryFn: () => routerShopApi.getProduct(Number(id)),
    enabled: !!id,
  });

  const orderMutation = useMutation({
    mutationFn: routerShopApi.createOrder,
    onSuccess: (order) => navigate(`/routers/success/${order.id}`, { state: { order } }),
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 402) {
        const detail = error.response.data?.detail;
        if (detail?.code === 'insufficient_funds') {
          setInsufficientFunds(detail as InsufficientFundsError);
          setErrorMessage(null);
          return;
        }
      }
      setInsufficientFunds(null);
      setErrorMessage(getApiErrorMessage(error, t('routers.orderError')));
    },
  });

  const selectedTariff = product?.tariffs.find((tariff) => tariff.id === selectedTariffId) ?? null;

  const formatPrice = (kopeks: number) => `${formatAmount(kopeks / 100)} ${currencySymbol}`;

  const handleSubmit = () => {
    if (!product || !selectedTariff) return;
    setErrorMessage(null);
    setInsufficientFunds(null);

    const payload: RouterOrderCreateRequest = {
      router_product_id: product.id,
      router_product_tariff_id: selectedTariff.id,
      delivery_provider: deliveryProvider,
      recipient_name: recipientName.trim(),
      recipient_phone: recipientPhone.trim(),
      recipient_address: recipientAddress.trim(),
      recipient_comment: recipientComment.trim() || undefined,
    };

    orderMutation.mutate(payload);
  };

  const isValid =
    !!selectedTariff &&
    recipientName.trim().length >= 2 &&
    recipientPhone.trim().length >= 5 &&
    recipientAddress.trim().length >= 5;

  if (isLoading || !product) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl animate-fade-in space-y-6">
      <button
        type="button"
        onClick={() => navigate('/routers')}
        className="text-sm text-dark-400 transition-colors hover:text-dark-200"
      >
        ← {t('routers.backToCatalog')}
      </button>

      <div className="card space-y-4">
        {product.image_url && (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-48 w-full rounded-lg object-cover"
          />
        )}
        <h1 className="text-2xl font-bold text-dark-100">{product.name}</h1>
        {product.description && <p className="text-sm text-dark-400">{product.description}</p>}
      </div>

      <div className="card space-y-3">
        <h2 className="text-lg font-semibold text-dark-100">{t('routers.selectTariff')}</h2>
        <div className="space-y-2">
          {product.tariffs.map((tariff) => (
            <label
              key={tariff.id}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                selectedTariffId === tariff.id
                  ? 'border-accent-500 bg-accent-500/10'
                  : 'border-dark-700 hover:border-dark-600'
              }`}
            >
              <input
                type="radio"
                name="tariff"
                checked={selectedTariffId === tariff.id}
                onChange={() => setSelectedTariffId(tariff.id)}
                className="mt-1"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-dark-100">{tariff.name}</span>
                  <span className="font-semibold text-accent-400">
                    {formatPrice(tariff.price_kopeks)}
                  </span>
                </div>
                {tariff.description && (
                  <p className="mt-1 text-sm text-dark-400">{tariff.description}</p>
                )}
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-semibold text-dark-100">{t('routers.delivery')}</h2>

        <div className="grid gap-2 sm:grid-cols-2">
          <label
            className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 ${
              deliveryProvider === 'cdek' ? 'border-accent-500 bg-accent-500/10' : 'border-dark-700'
            }`}
          >
            <input
              type="radio"
              name="delivery"
              checked={deliveryProvider === 'cdek'}
              onChange={() => setDeliveryProvider('cdek')}
            />
            <span>{t('routers.deliveryCdek')}</span>
          </label>
          <label
            className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 ${
              deliveryProvider === 'yandex_delivery'
                ? 'border-accent-500 bg-accent-500/10'
                : 'border-dark-700'
            }`}
          >
            <input
              type="radio"
              name="delivery"
              checked={deliveryProvider === 'yandex_delivery'}
              onChange={() => setDeliveryProvider('yandex_delivery')}
            />
            <span>{t('routers.deliveryYandex')}</span>
          </label>
        </div>

        <div>
          <label className="mb-1 block text-sm text-dark-300">{t('routers.recipientName')}</label>
          <input
            className="input w-full"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder={t('routers.recipientNamePlaceholder')}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-dark-300">{t('routers.recipientPhone')}</label>
          <input
            className="input w-full"
            type="tel"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            placeholder="+7..."
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-dark-300">
            {t('routers.recipientAddress')}
          </label>
          <textarea
            className="input w-full resize-y"
            rows={3}
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            placeholder={t('routers.recipientAddressPlaceholder')}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-dark-300">
            {t('routers.recipientComment')}
          </label>
          <input
            className="input w-full"
            value={recipientComment}
            onChange={(e) => setRecipientComment(e.target.value)}
            placeholder={t('routers.recipientCommentPlaceholder')}
          />
        </div>
      </div>

      {insufficientFunds && (
        <InsufficientBalancePrompt missingAmountKopeks={insufficientFunds.missing_amount} />
      )}

      {errorMessage && (
        <div className="rounded-lg border border-error-500/30 bg-error-500/10 p-3 text-sm text-error-400">
          {errorMessage}
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!isValid || orderMutation.isPending}
        className="w-full rounded-lg bg-accent-500 py-3 font-medium text-white transition-colors hover:bg-accent-600 disabled:opacity-50"
      >
        {orderMutation.isPending
          ? t('common.saving')
          : selectedTariff
            ? t('routers.pay', { price: formatPrice(selectedTariff.price_kopeks) })
            : t('routers.selectTariffFirst')}
      </button>
    </div>
  );
}
