import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { routerShopApi } from '../api/routerShop';
import { useCurrency } from '../hooks/useCurrency';

export default function Routers() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { formatAmount, currencySymbol } = useCurrency();

  const { data: products, isLoading } = useQuery({
    queryKey: ['router-catalog'],
    queryFn: routerShopApi.getCatalog,
  });

  const formatPrice = (kopeks: number) => `${formatAmount(kopeks / 100)} ${currencySymbol}`;

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-dark-100">{t('routers.title')}</h1>
        <p className="text-sm text-dark-400">{t('routers.subtitle')}</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
        </div>
      ) : !products?.length ? (
        <div className="rounded-xl border border-dark-700 bg-dark-800 p-8 text-center text-dark-400">
          {t('routers.empty')}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {products.map((product) => {
            const minPrice = Math.min(...product.tariffs.map((tariff) => tariff.price_kopeks));
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => navigate(`/routers/${product.id}`)}
                className="rounded-xl border border-dark-700 bg-dark-800 p-4 text-left transition-colors hover:border-accent-500/50"
              >
                {product.image_url && (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="mb-3 h-40 w-full rounded-lg object-cover"
                  />
                )}
                <h2 className="mb-1 text-lg font-semibold text-dark-100">{product.name}</h2>
                {product.description && (
                  <p className="mb-3 line-clamp-3 text-sm text-dark-400">{product.description}</p>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-dark-500">
                    {t('routers.tariffsCount', { count: product.tariffs.length })}
                  </span>
                  <span className="font-medium text-accent-400">
                    {t('routers.fromPrice', { price: formatPrice(minPrice) })}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
