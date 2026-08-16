import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { landingApi, type BasePricingPeriod } from '../api/landings';
import MarketingLayout, { openCabinetAuth } from './marketing/MarketingLayout';
import { buildHomeJsonLd, DEFAULT_HOME_FAQ } from './marketing/homeFaq';
import {
  DEFAULT_HOME_RECOMMENDED_APPS,
  resolveHomeRecommendedProviders,
} from './marketing/homeRecommendedApps';
import { brandingApi } from '../api/branding';

const BUY_SLUG = '1-moutch';
const HOMEPAGE_PERIODS = [30, 90, 180] as const;
const POPULAR_DAYS = 90;

const PERIOD_META: Record<
  number,
  {
    title: string;
    unit: string;
    months: number;
    feature: string;
  }
> = {
  30: {
    title: '1 месяц',
    unit: 'в месяц',
    months: 1,
    feature: '✓ Полный доступ ко всем серверам',
  },
  90: {
    title: '3 месяца',
    unit: 'за 3 месяца',
    months: 3,
    feature: '✓ Один платёж на весь период',
  },
  180: {
    title: '6 месяцев',
    unit: 'за 6 месяцев',
    months: 6,
    feature: '✓ Один платёж на весь период',
  },
};

function formatRub(kopeks: number): string {
  return `${Math.round(kopeks / 100).toLocaleString('ru-RU')} ₽`;
}

function periodHint(period: BasePricingPeriod, monthlyKopeks: number | null): string | null {
  const meta = PERIOD_META[period.days];
  if (!meta || meta.months <= 1 || !monthlyKopeks) return null;

  const perMonth = Math.round(period.price_kopeks / meta.months / 100);
  const fullPrice = monthlyKopeks * meta.months;
  const savings = Math.max(0, Math.round((fullPrice - period.price_kopeks) / 100));
  if (savings > 0) {
    return `Около ${perMonth.toLocaleString('ru-RU')} ₽ в месяц · Экономия ${savings.toLocaleString('ru-RU')} ₽`;
  }
  return `Около ${perMonth.toLocaleString('ru-RU')} ₽ в месяц`;
}

export default function MarketingHome() {
  const navigate = useNavigate();
  const [ip, setIp] = useState('Определяем…');
  const [geo, setGeo] = useState('Не защищено');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: basePricing, isLoading: pricingLoading } = useQuery({
    queryKey: ['landing', 'base-pricing'],
    queryFn: () => landingApi.getBasePricing(),
    staleTime: 60_000,
  });

  const { data: homeFaq } = useQuery({
    queryKey: ['home-faq'],
    queryFn: brandingApi.getHomeFaq,
    staleTime: 60_000,
  });

  const { data: recommendedAppsConfig } = useQuery({
    queryKey: ['home-recommended-apps'],
    queryFn: brandingApi.getHomeRecommendedApps,
    staleTime: 60_000,
  });

  const faqContent = homeFaq ?? DEFAULT_HOME_FAQ;
  const appsEnabled =
    recommendedAppsConfig?.enabled ?? DEFAULT_HOME_RECOMMENDED_APPS.enabled;
  const recommendedProviders = useMemo(
    () =>
      resolveHomeRecommendedProviders(
        recommendedAppsConfig?.apps ?? DEFAULT_HOME_RECOMMENDED_APPS.apps,
        recommendedAppsConfig?.happ_links,
      ),
    [recommendedAppsConfig?.apps, recommendedAppsConfig?.happ_links],
  );
  const homeJsonLd = useMemo(() => buildHomeJsonLd(undefined, faqContent.items), [faqContent.items]);

  const monthlyKopeks = useMemo(
    () => basePricing?.periods.find((p) => p.days === 30)?.price_kopeks ?? null,
    [basePricing],
  );

  const homepagePeriods = useMemo(() => {
    if (!basePricing) return [];
    return HOMEPAGE_PERIODS.map((days) => basePricing.periods.find((p) => p.days === days)).filter(
      (p): p is BasePricingPeriod => Boolean(p),
    );
  }, [basePricing]);

  useEffect(() => {
    let cancelled = false;
    const loadIp = async () => {
      try {
        const res = await fetch('https://api.ipify.org?format=json');
        const data = (await res.json()) as { ip?: string };
        if (cancelled || !data.ip) return;
        setIp(data.ip);
        try {
          const geoRes = await fetch(`https://ipapi.co/${data.ip}/json/`);
          const geoData = (await geoRes.json()) as { city?: string; country_code?: string };
          if (!cancelled && geoData.city) setGeo(`${geoData.city}, ${geoData.country_code ?? ''}`.trim());
        } catch {
          /* ignore */
        }
      } catch {
        try {
          const res2 = await fetch('https://ipinfo.io/json');
          const data2 = (await res2.json()) as { ip?: string; city?: string };
          if (cancelled) return;
          setIp(data2.ip || 'Нужен VPN');
          setGeo(data2.city || 'Скрыт');
        } catch {
          if (!cancelled) {
            setIp('Нужен VPN');
            setGeo('Скрыт');
          }
        }
      }
    };
    void loadIp();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MarketingLayout
      title="VPN BRO — быстрый VPN и готовые роутеры OpenWrt"
      description="VPN BRO: стабильный VPN, готовые роутеры с OpenWrt, инструкции по Forkop, Podkop и Zapret. Подключение за минуты."
      path="/"
      jsonLd={homeJsonLd}
    >
      <main>
        <section className="mx-auto max-w-4xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent-500/25 bg-accent-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-accent-300">
              24VPNBRO.RU · Конфиденциальность
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-dark-50 sm:text-5xl lg:text-6xl">
              Интернет{' '}
              <span className="bg-gradient-to-r from-accent-300 via-accent-500 to-accent-400 bg-clip-text text-transparent">
                без границ
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-dark-300 sm:text-base">
              Стабильный доступ без ограничений. Скорость до 1 Гбит/с, 3 дня теста бесплатно и один ключ на любое
              устройство.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button type="button" className="btn-primary px-6 py-3" onClick={() => openCabinetAuth(navigate)}>
                Бесплатный тест
              </button>
              <button
                type="button"
                className="btn-secondary px-6 py-3"
                onClick={() => document.getElementById('tariffs')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Смотреть цены
              </button>
            </div>

            <div className="bento-card mx-auto mt-8 flex max-w-xl flex-col gap-4 p-4 text-left sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent-500/20 bg-accent-500/10 text-accent-400">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="12" cy="5" r="2.2" />
                    <circle cx="5" cy="19" r="2.2" />
                    <circle cx="19" cy="19" r="2.2" />
                    <path d="M12 7.2v3.2M12 10.4 5.8 17M12 10.4l6.2 6.6" />
                  </svg>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-dark-500">Ваш IP-адрес</div>
                  <div className="font-semibold text-dark-50">{ip}</div>
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-dark-500">Локация</div>
                <div className="text-xs font-bold uppercase tracking-[0.12em] text-dark-200">{geo}</div>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="tariffs" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mb-8 text-center sm:mb-10">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-accent-400">Простые тарифы</p>
            <h2 className="font-display text-2xl font-bold text-dark-50 sm:text-3xl">Выберите свой тариф</h2>
            <p className="mx-auto mt-3 max-w-xl px-1 text-sm leading-relaxed text-dark-400">
              Все серверы, высокая скорость и полный доступ без скрытых платежей.
            </p>
          </div>

          {pricingLoading && (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bento-card h-72 animate-pulse bg-dark-800/40" />
              ))}
            </div>
          )}

          {!pricingLoading && homepagePeriods.length > 0 && (
            <div className="grid grid-cols-1 items-stretch gap-4 sm:gap-5 md:grid-cols-3">
              {homepagePeriods.map((period) => {
                const meta = PERIOD_META[period.days];
                if (!meta) return null;
                const isPopular = period.days === POPULAR_DAYS;
                const isLong = period.days > 30;
                const hint =
                  periodHint(period, monthlyKopeks) ||
                  (period.days === 30
                    ? 'Оплата помесячно, продление в любой момент'
                    : 'Один платёж на весь период');

                return (
                  <article
                    key={period.days}
                    className={`bento-card relative flex h-full flex-col overflow-hidden p-5 text-center sm:p-6 lg:p-7 ${
                      isPopular ? 'border-accent-500/45 shadow-lg shadow-accent-500/10' : ''
                    }`}
                  >
                    <div className="mb-4 flex min-h-[1.75rem] items-center justify-center">
                      {isPopular ? (
                        <span className="rounded-full border border-accent-500/35 bg-accent-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent-300">
                          Популярный выбор
                        </span>
                      ) : isLong ? (
                        <span className="rounded-full border border-dark-600/80 bg-dark-800/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-dark-300">
                          Выгодный
                        </span>
                      ) : (
                        <span className="invisible rounded-full px-3 py-1 text-[10px]">placeholder</span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-dark-50 sm:text-xl">{meta.title}</h3>

                    <div className="mt-4 flex flex-col items-center gap-1">
                      <p className="font-display text-[2rem] font-bold leading-none text-dark-50 sm:text-4xl">
                        {formatRub(period.price_kopeks)}
                      </p>
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-dark-400 sm:text-sm">
                        {meta.unit}
                      </p>
                    </div>

                    <p className="mx-auto mt-4 min-h-[2.75rem] max-w-[16rem] text-sm leading-relaxed text-dark-400">
                      {hint}
                    </p>

                    <p className="mt-4 text-sm text-dark-300">{meta.feature}</p>

                    <div className="mt-auto pt-6">
                      <Link
                        to={`/buy/${BUY_SLUG}`}
                        className={`inline-flex w-full items-center justify-center py-3 ${
                          isPopular ? 'btn-primary' : 'btn-secondary'
                        }`}
                      >
                        Оформить
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="mb-10 text-center font-display text-2xl font-bold text-dark-50 sm:text-3xl">Почему VPN BRO?</h2>
          <div className="mb-4 grid gap-4 md:grid-cols-3">
            {[
              {
                title: 'Smart Tunneling',
                text: 'Автоматический обход DPI и фильтров провайдера.',
                tone: 'text-accent-400 bg-accent-500/15',
                icon: (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                ),
              },
              {
                title: 'Глобальная сеть',
                text: 'Переключайтесь между локациями мгновенно.',
                tone: 'text-accent-300 bg-accent-500/10',
                icon: (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18" />
                    <path d="M12 3a14 14 0 0 1 0 18" />
                    <path d="M12 3a14 14 0 0 0 0 18" />
                  </svg>
                ),
              },
              {
                title: 'Максимальная скорость',
                text: '10-гигабитные порты на всех основных узлах.',
                tone: 'text-accent-500 bg-accent-500/15',
                icon: (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5.5 17.5a8.5 8.5 0 1 1 13 0" />
                    <path d="m12 13 3.5-3.5" />
                    <circle cx="12" cy="13" r="1.2" fill="currentColor" stroke="none" />
                  </svg>
                ),
              },
            ].map((item) => (
              <div key={item.title} className="bento-card p-6">
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ${item.tone}`}>
                  {item.icon}
                </div>
                <h3 className="mb-2 font-display text-lg font-bold text-dark-50">{item.title}</h3>
                <p className="text-sm leading-relaxed text-dark-400">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { value: '< 10 мс', label: 'Пинг до серверов', accent: true },
              { value: '10 Гбит/с', label: 'Скорость портов', accent: false },
              { value: '24/7', label: 'Техподдержка', accent: true },
              { value: '90 дней', label: 'Гарантия возврата', accent: false },
            ].map((stat) => (
              <div key={stat.label} className="bento-card p-5 text-center">
                <div className={`font-display text-xl font-bold ${stat.accent ? 'text-accent-400' : 'text-dark-50'}`}>
                  {stat.value}
                </div>
                <div className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-dark-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mb-8 text-center">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-accent-400">FAQ</p>
            <h2 className="font-display text-2xl font-bold text-dark-50 sm:text-3xl">{faqContent.title}</h2>
            {faqContent.subtitle ? (
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-dark-400">
                {faqContent.subtitle}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            {faqContent.items.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={`${item.question}-${index}`} className="border-b border-dark-700/50">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 py-4 text-left"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                  >
                    <span className="text-sm font-semibold text-dark-100 sm:text-base">{item.question}</span>
                    <span className="text-accent-400">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-sm leading-relaxed text-dark-400">{item.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {appsEnabled && (
          <section className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
            <h2 className="mb-3 text-center font-display text-2xl font-bold text-dark-50 sm:text-3xl">
              Работает на всех устройствах
            </h2>
            <p className="mx-auto mb-8 max-w-2xl text-center text-sm leading-relaxed text-dark-400">
              Подключение за пару минут. Один ключ — на телефон, ПК и ТВ. Скачайте{' '}
              {recommendedProviders.map((provider, index) => (
                <span key={provider.id}>
                  {index > 0 ? (index === recommendedProviders.length - 1 ? ' или ' : ', ') : null}
                  <a
                    href={provider.hubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-400 transition-colors hover:text-accent-300"
                  >
                    {provider.name}
                  </a>
                </span>
              ))}{' '}
              и импортируйте подписку из личного кабинета.
            </p>

            <div className="space-y-10">
              {recommendedProviders.map((provider) => (
                <div key={provider.id}>
                  {recommendedProviders.length > 1 && (
                    <h3 className="mb-4 text-center text-sm font-semibold uppercase tracking-[0.12em] text-dark-300">
                      {provider.name}
                    </h3>
                  )}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {provider.platforms.map((app) => (
                      <a
                        key={`${provider.id}-${app.id}`}
                        href={app.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bento-card-hover group flex flex-col items-center gap-2 p-4 text-center"
                      >
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-dark-700/60 bg-dark-800/60 text-dark-200">
                          {app.icon}
                        </div>
                        <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-dark-100">
                          {app.name}
                        </div>
                        <div className="text-[11px] text-dark-500">{provider.name}</div>
                        <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-accent-400 opacity-0 transition-opacity group-hover:opacity-100">
                          Скачать
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </MarketingLayout>
  );
}
