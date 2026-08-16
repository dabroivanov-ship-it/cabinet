import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { subscriptionApi } from '../../api/subscription';
import { useCurrency } from '../../hooks/useCurrency';
import { useFeatureFlags } from '../../hooks/useFeatureFlags';
import type { Tariff } from '../../types';

function formatPeriodPrice(
  kopeks: number,
  formatAmount: (amount: number) => string,
  currencySymbol: string,
  freeLabel: string,
) {
  if (kopeks === 0) return freeLabel;
  return `${formatAmount(kopeks / 100)} ${currencySymbol}`;
}

function TariffPricingCard({
  tariff,
  formatAmount,
  currencySymbol,
}: {
  tariff: Tariff;
  formatAmount: (amount: number) => string;
  currencySymbol: string;
}) {
  const { t } = useTranslation();
  const freeLabel = t('subscription.free', 'Бесплатно');

  const minPeriodPrice = useMemo(() => {
    if (tariff.is_daily && tariff.daily_price_kopeks) {
      return tariff.daily_price_kopeks;
    }
    if (!tariff.periods.length) return null;
    return Math.min(...tariff.periods.map((p) => p.price_kopeks));
  }, [tariff]);

  return (
    <article className="bento-card flex h-full flex-col p-5">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-dark-50">{tariff.name}</h3>
        {tariff.description && <p className="mt-1 text-sm text-dark-400">{tariff.description}</p>}
      </div>

      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-dark-800 px-2.5 py-1 text-dark-300">
          {tariff.traffic_limit_label}
        </span>
        <span className="rounded-full bg-dark-800 px-2.5 py-1 text-dark-300">
          {t('info.pricing.devices', { count: tariff.device_limit })}
        </span>
        {tariff.servers_count > 0 && (
          <span className="rounded-full bg-dark-800 px-2.5 py-1 text-dark-300">
            {t('info.pricing.servers', { count: tariff.servers_count })}
          </span>
        )}
      </div>

      {tariff.is_daily && tariff.daily_price_kopeks ? (
        <div className="mb-4">
          <div className="text-3xl font-black italic text-dark-50">
            {formatPeriodPrice(tariff.daily_price_kopeks, formatAmount, currencySymbol, freeLabel)}
          </div>
          <div className="text-xs uppercase tracking-wider text-dark-400">
            {t('info.pricing.perDay')}
          </div>
        </div>
      ) : tariff.periods.length > 0 ? (
        <div className="mb-4 space-y-2">
          {tariff.periods.map((period) => (
            <div
              key={period.days}
              className="flex items-center justify-between rounded-xl bg-dark-800/60 px-3 py-2 text-sm"
            >
              <span className="text-dark-300">{period.label}</span>
              <div className="text-right">
                <div className="font-semibold text-dark-100">
                  {formatPeriodPrice(period.price_kopeks, formatAmount, currencySymbol, freeLabel)}
                </div>
                {period.original_price_kopeks &&
                  period.original_price_kopeks > period.price_kopeks && (
                    <div className="text-xs text-dark-500 line-through">
                      {formatPeriodPrice(
                        period.original_price_kopeks,
                        formatAmount,
                        currencySymbol,
                        freeLabel,
                      )}
                    </div>
                  )}
              </div>
            </div>
          ))}
        </div>
      ) : minPeriodPrice != null ? (
        <div className="mb-4 text-3xl font-black italic text-dark-50">
          {t('info.pricing.from')}{' '}
          {formatPeriodPrice(minPeriodPrice, formatAmount, currencySymbol, freeLabel)}
        </div>
      ) : null}

      <Link
        to="/subscription/purchase"
        className="mt-auto inline-flex w-full items-center justify-center rounded-xl bg-accent-500 px-4 py-3 text-sm font-semibold text-dark-950 transition-colors hover:bg-accent-400"
      >
        {t('info.pricing.buySubscription')}
      </Link>
    </article>
  );
}

export function PricingTab() {
  const { t } = useTranslation();
  const { formatAmount, currencySymbol } = useCurrency();
  const freeLabel = t('subscription.free', 'Бесплатно');
  const { routersEnabled } = useFeatureFlags();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['pricing-catalog'],
    queryFn: () => subscriptionApi.getPricingCatalog(),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
      </div>
    );
  }

  if (isError || !data) {
    return <div className="py-8 text-center text-dark-400">{t('info.pricing.loadError')}</div>;
  }

  const catalog = data;
  const hasVpnPricing =
    catalog.sales_mode === 'tariffs'
      ? (catalog.tariffs?.length ?? 0) > 0
      : (catalog.periods?.length ?? 0) > 0;
  const hasRouters = routersEnabled && (catalog.routers?.length ?? 0) > 0;

  if (!hasVpnPricing && !hasRouters) {
    return <div className="py-8 text-center text-dark-400">{t('info.pricing.empty')}</div>;
  }

  return (
    <div className="space-y-8">
      {catalog.promo_group_name && (
        <div className="rounded-xl border border-accent-500/30 bg-accent-500/10 px-4 py-3 text-sm text-accent-300">
          {t('info.pricing.promoGroup', { name: catalog.promo_group_name })}
        </div>
      )}

      {hasVpnPricing && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-dark-100">{t('info.pricing.vpnTitle')}</h2>
            <p className="text-sm text-dark-400">{t('info.pricing.vpnSubtitle')}</p>
          </div>

          {catalog.sales_mode === 'tariffs' && catalog.tariffs ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {catalog.tariffs.map((tariff) => (
                <TariffPricingCard
                  key={tariff.id}
                  tariff={tariff}
                  formatAmount={formatAmount}
                  currencySymbol={currencySymbol}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {catalog.periods && catalog.periods.length > 0 && (
                <div className="bento-card p-5">
                  <h3 className="mb-3 font-semibold text-dark-100">
                    {t('info.pricing.periodsTitle')}
                  </h3>
                  <div className="space-y-2">
                    {catalog.periods.map((period) => (
                      <div
                        key={period.id ?? period.period_days}
                        className="flex items-center justify-between rounded-xl bg-dark-800/60 px-3 py-2 text-sm"
                      >
                        <span className="text-dark-300">{period.label}</span>
                        <span className="font-semibold text-dark-100">
                          {formatPeriodPrice(
                            period.price_kopeks,
                            formatAmount,
                            currencySymbol,
                            freeLabel,
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {catalog.traffic?.options && catalog.traffic.options.length > 0 && (
                <div className="bento-card p-5">
                  <h3 className="mb-3 font-semibold text-dark-100">
                    {t('info.pricing.trafficTitle')}
                  </h3>
                  <div className="space-y-2">
                    {catalog.traffic.options.map((option) => (
                      <div
                        key={option.value}
                        className="flex items-center justify-between rounded-xl bg-dark-800/60 px-3 py-2 text-sm"
                      >
                        <span className="text-dark-300">{option.label}</span>
                        <span className="font-semibold text-dark-100">
                          {formatPeriodPrice(
                            option.price_kopeks,
                            formatAmount,
                            currencySymbol,
                            freeLabel,
                          )}{' '}
                          / {t('info.pricing.perMonth')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {catalog.devices && (
                <div className="bento-card p-5">
                  <h3 className="mb-2 font-semibold text-dark-100">
                    {t('info.pricing.devicesTitle')}
                  </h3>
                  <p className="text-sm text-dark-400">
                    {t('info.pricing.devicesIncluded', {
                      count: catalog.devices.default ?? 1,
                    })}
                    {catalog.devices.price_per_device_kopeks > 0 &&
                      ` · ${t('info.pricing.extraDevice', {
                        price: formatPeriodPrice(
                          catalog.devices.price_per_device_kopeks,
                          formatAmount,
                          currencySymbol,
                          freeLabel,
                        ),
                      })}`}
                  </p>
                </div>
              )}

              <Link
                to="/subscription/purchase"
                className="inline-flex items-center justify-center rounded-xl bg-accent-500 px-5 py-3 text-sm font-semibold text-dark-950 transition-colors hover:bg-accent-400"
              >
                {t('info.pricing.buySubscription')}
              </Link>
            </div>
          )}
        </section>
      )}

      {hasRouters && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-dark-100">
              {t('info.pricing.routersTitle')}
            </h2>
            <p className="text-sm text-dark-400">{t('info.pricing.routersSubtitle')}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {catalog.routers.map((product) => {
              const minPrice = Math.min(...product.tariffs.map((tariff) => tariff.price_kopeks));
              return (
                <article key={product.id} className="bento-card flex h-full flex-col p-5">
                  {product.image_url && (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="mb-3 h-36 w-full rounded-xl object-cover"
                    />
                  )}
                  <h3 className="text-lg font-bold text-dark-50">{product.name}</h3>
                  {product.description && (
                    <p className="mt-1 text-sm text-dark-400">{product.description}</p>
                  )}

                  <div className="my-4 space-y-2">
                    {product.tariffs.map((tariff) => (
                      <div
                        key={tariff.id}
                        className="flex items-center justify-between rounded-xl bg-dark-800/60 px-3 py-2 text-sm"
                      >
                        <span className="text-dark-300">{tariff.name}</span>
                        <span className="font-semibold text-dark-100">
                          {formatPeriodPrice(
                            tariff.price_kopeks,
                            formatAmount,
                            currencySymbol,
                            freeLabel,
                          )}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mb-4 text-sm text-dark-400">
                    {t('info.pricing.from')}{' '}
                    <span className="font-semibold text-dark-100">
                      {formatPeriodPrice(minPrice, formatAmount, currencySymbol, freeLabel)}
                    </span>
                  </div>

                  <Link
                    to={`/routers/${product.id}`}
                    className="mt-auto inline-flex w-full items-center justify-center rounded-xl border border-dark-600 px-4 py-3 text-sm font-semibold text-dark-100 transition-colors hover:border-accent-500/50 hover:text-accent-300"
                  >
                    {t('info.pricing.orderRouter')}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
