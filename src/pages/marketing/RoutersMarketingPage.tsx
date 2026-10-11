import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { routerShopApi } from '@/api/routerShop';
import { useCurrency } from '@/hooks/useCurrency';
import MarketingLayout from './MarketingLayout';

const BENEFITS = [
  {
    title: 'Одна настройка на всю квартиру',
    text: 'Параметры VPN задаются на роутере; устройства подключаются к привычной сети Wi‑Fi. Так проще держать единый сценарий для семьи, без отдельной установки клиента на каждый гаджет там, где это возможно и уместно.',
  },
  {
    title: 'ТВ, приставки и «умный дом»',
    text: 'Для части техники отдельное VPN‑приложение недоступно или неудобно. Роутер может выступать общей точкой выхода в сеть для устройств, которые работают только через Wi‑Fi или кабель.',
  },
  {
    title: 'Проще сопровождать',
    text: 'Обновления и изменения настроек сосредоточены в одном месте — в панели роутера. Это снижает риск рассинхрона между телефоном, планшетом и ПК.',
  },
  {
    title: 'Защищённый канал до сервера VPN',
    text: 'Трафик между роутером и VPN‑сервисом шифруется по выбранному протоколу. Это не отменяет ответственности пользователя за соблюдение законов и правил ресурсов.',
  },
] as const;

const FAQ = [
  {
    q: 'Что такое VPN-роутер и зачем его покупать?',
    a: 'VPN-роутер — это Wi‑Fi роутер с уже настроенным VPN. Все устройства в квартире подключаются к обычной сети, а шифрованный туннель работает на уровне роутера — без установки приложения на каждый телефон, ТВ или приставку.',
  },
  {
    q: 'Нужно ли самостоятельно настраивать VPN после покупки?',
    a: 'Нет. Роутеры VPN BRO поставляются готовыми к работе: прошивка OpenWrt или KeeneticOS, настроенный VLESS и инструкция по подключению. Достаточно включить устройство и подключить технику к Wi‑Fi.',
  },
  {
    q: 'Какой VPN-роутер выбрать?',
    a: 'Сравните модели в каталоге на этой странице: у каждой есть описание и цена. Это те же роутеры, что в личном кабинете. Заказ оформляется после входа.',
  },
  {
    q: 'Есть ли доставка VPN-роутеров по России?',
    a: (
      <>
        Да, VPN BRO отправляет готовые роутеры по России. Оформить заказ можно на сайте или в{' '}
        <a href="https://t.me/dima_dabro" target="_blank" rel="noopener noreferrer" className="text-accent-400 hover:text-accent-300">
          Telegram
        </a>{' '}
        — менеджер уточнит сроки и способ доставки.
      </>
    ),
  },
] as const;

function RouterIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="3" y="8" width="18" height="10" rx="2" />
      <path d="M7 8V6m5 2V5m5 3V6M8 13h.01M12 13h.01M16 13h.01" />
    </svg>
  );
}

export default function RoutersMarketingPage() {
  const { t } = useTranslation();
  const { formatAmount, currencySymbol } = useCurrency();
  const { data: products, isLoading } = useQuery({
    queryKey: ['router-catalog'],
    queryFn: routerShopApi.getCatalog,
  });

  const formatPrice = (kopeks: number) => `${formatAmount(kopeks / 100)} ${currencySymbol}`;

  return (
    <MarketingLayout
      title="Купить VPN-роутер | VPN BRO"
      description="Готовые VPN-роутеры из каталога кабинета: прошиты и настроены, доставка по России."
      path="/routers"
    >
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <nav className="mb-2 text-[11px] text-dark-500" aria-label="Хлебные крошки">
          <ol className="flex flex-wrap items-center gap-1">
            <li>
              <Link to="/" className="transition-colors hover:text-accent-400">
                Главная
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-dark-400">Купить VPN-роутер</li>
          </ol>
        </nav>
      </div>

      <section className="mx-auto max-w-4xl px-4 pb-10 pt-8 text-center sm:px-6 sm:pb-14 sm:pt-12">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-500/25 bg-accent-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-accent-300">
          Plug & Play · Доставка по России
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-dark-50 sm:text-5xl">
          Купить VPN-роутер{' '}
          <span className="bg-gradient-to-r from-accent-300 via-accent-500 to-accent-400 bg-clip-text text-transparent">
            в наличии
          </span>
        </h1>
      </section>

      <section id="catalog" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6" aria-labelledby="catalog-heading">
        <h2 id="catalog-heading" className="mb-3 text-center font-display text-2xl font-bold text-dark-50 sm:text-3xl">
          Каталог VPN-роутеров
        </h2>
        <p className="mx-auto mb-10 max-w-2xl text-center text-sm leading-relaxed text-dark-400">
          Выберите модель под задачу и бюджет — все роутеры прошиты, настроены и готовы к работе с VPN BRO.
        </p>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
          </div>
        ) : !products?.length ? (
          <div className="bento-card p-8 text-center text-dark-400">{t('routers.empty')}</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5">
            {products.map((product) => {
              if (!product.tariffs.length) return null;
              const minPrice = Math.min(...product.tariffs.map((tariff) => tariff.price_kopeks));
              return (
                <article key={product.id} className="bento-card flex h-full flex-col p-6 text-center sm:p-7">
                  <div className="mb-6">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="mx-auto h-40 w-full rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-400">
                        <RouterIcon />
                      </div>
                    )}
                  </div>
                  <h3 className="mb-1 font-display text-lg font-bold text-dark-50">{product.name}</h3>
                  {product.description ? (
                    <p className="mb-6 flex-grow text-sm leading-relaxed text-dark-400">{product.description}</p>
                  ) : (
                    <div className="mb-6 flex-grow" />
                  )}
                  <p className="mb-2 text-sm text-dark-500">
                    {t('routers.tariffsCount', { count: product.tariffs.length })}
                  </p>
                  <div className="mb-6 font-display text-3xl font-bold text-dark-50">
                    {t('routers.fromPrice', { price: formatPrice(minPrice) })}
                  </div>
                  <Link to={`/routers/${product.id}`} className="btn-primary w-full py-3">
                    Заказать
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6" aria-labelledby="why-router-heading">
        <h2 id="why-router-heading" className="mb-3 text-center font-display text-2xl font-bold text-dark-50 sm:text-3xl">
          Плюсы роутера с VPN
        </h2>
        <p className="mx-auto mb-8 max-w-2xl text-center text-sm leading-relaxed text-dark-400">
          Ниже — обычные технические и бытовые удобства такой схемы. Скорость и доступность сервисов зависят от многих
          факторов; мы не обещаем конкретный результат для сторонних сайтов и приложений.
        </p>

        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {BENEFITS.map((item) => (
            <div key={item.title} className="bento-card p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-400">
                <RouterIcon />
              </div>
              <h3 className="mb-2 font-display text-lg font-bold text-dark-50">{item.title}</h3>
              <p className="text-sm leading-relaxed text-dark-400">{item.text}</p>
            </div>
          ))}
        </div>

        <p className="mx-auto max-w-3xl rounded-2xl border border-dark-700/50 bg-dark-800/40 px-5 py-4 text-center text-xs leading-relaxed text-dark-500">
          <strong className="font-bold uppercase tracking-wider text-dark-400">Важно.</strong> VPN BRO предоставляет
          технические средства связи. Используйте их только в законных целях и с учётом законодательства РФ,
          пользовательских соглашений сайтов и сервисов.
        </p>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-4 pb-20 sm:px-6" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="mb-8 text-center font-display text-2xl font-bold text-dark-50 sm:text-3xl">
          Частые вопросы
        </h2>
        <div className="space-y-3">
          {FAQ.map((item) => (
            <details key={item.q} className="bento-card group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-dark-50">
                <span>{item.q}</span>
                <span className="text-accent-400 transition-transform group-open:rotate-180" aria-hidden="true">
                  ▾
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-dark-400">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}
