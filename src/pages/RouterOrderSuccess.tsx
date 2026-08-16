import { useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { RouterOrder } from '../api/routerShop';
import { useCurrency } from '../hooks/useCurrency';

export default function RouterOrderSuccess() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const order = location.state?.order as RouterOrder | undefined;
  const { formatAmount, currencySymbol } = useCurrency();

  if (!order) {
    return (
      <div className="py-16 text-center">
        <p className="text-dark-400">{t('routers.orderNotFound')}</p>
        <button
          type="button"
          onClick={() => navigate('/routers')}
          className="mt-4 text-accent-400 hover:underline"
        >
          {t('routers.backToCatalog')}
        </button>
      </div>
    );
  }

  const formatPrice = (kopeks: number) => `${formatAmount(kopeks / 100)} ${currencySymbol}`;
  const deliveryLabel =
    order.delivery_provider === 'cdek' ? t('routers.deliveryCdek') : t('routers.deliveryYandex');

  return (
    <div className="mx-auto max-w-lg animate-fade-in space-y-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-500/20 text-3xl">
        ✓
      </div>
      <div>
        <h1 className="text-2xl font-bold text-dark-100">{t('routers.orderSuccessTitle')}</h1>
        <p className="mt-2 text-dark-400">{t('routers.orderSuccessSubtitle')}</p>
      </div>

      <div className="card space-y-3 text-left text-sm">
        <div className="flex justify-between">
          <span className="text-dark-500">{t('routers.orderNumber')}</span>
          <span className="text-dark-100">#{id ?? order.id}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-dark-500">{t('routers.product')}</span>
          <span className="text-dark-100">{order.product_name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-dark-500">{t('routers.tariff')}</span>
          <span className="text-dark-100">{order.tariff_name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-dark-500">{t('routers.paid')}</span>
          <span className="font-medium text-accent-400">{formatPrice(order.amount_kopeks)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-dark-500">{t('routers.delivery')}</span>
          <span className="text-dark-100">{deliveryLabel}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="shrink-0 text-dark-500">{t('routers.recipientAddress')}</span>
          <span className="text-right text-dark-100">{order.recipient_address}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate('/routers')}
        className="rounded-lg bg-accent-500 px-6 py-2.5 text-white hover:bg-accent-600"
      >
        {t('routers.backToCatalog')}
      </button>
    </div>
  );
}
