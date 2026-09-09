import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { ReactElement } from 'react';
import { guidesApi, type GuideCategoryPublic } from '../../api/guides';
import MarketingLayout from './MarketingLayout';
import { sanitizeMarketingHtml } from '@/utils/sanitizeMarketingHtml';

const CATEGORY_ICONS: Record<string, ReactElement> = {
  routers: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 12h14M8 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" />
      <path d="M12 12V7m0 0 2.5 2.5M12 7 9.5 9.5" />
    </svg>
  ),
  vpn: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 3 4.5 6.5v5.2c0 4.6 3.2 8.7 7.5 9.8 4.3-1.1 7.5-5.2 7.5-9.8V6.5L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  openwrt: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M7 18v2m10-2v2M8 10h.01M12 10h.01M16 10h.01" />
    </svg>
  ),
};

const FALLBACK_HUB = {
  kicker: 'База знаний',
  title: 'Центр',
  titleHighlight: 'инструкций',
  description:
    'Подробные гайды по настройке VPN, прошивке роутеров OpenWRT и установке VLESS Reality.',
  metaTitle: 'Инструкции по VPN и прошивке роутеров OpenWrt | VPN BRO',
  metaDescription:
    'Центр инструкций VPN BRO: прошивка OpenWrt, установка Forkop и Podkop, Zapret, настройка VLESS Reality на ТВ и ПК.',
  categories: [
    {
      title: 'Прошивка роутеров',
      description: 'Как выбрать модель, прошить OpenWrt без риска и настроить VPN на роутере.',
      icon: 'routers',
      featured: { href: '/openwrt-routers', label: 'Как прошить роутер на OpenWrt — полный гайд' },
      links: [
        { href: '/netis', label: 'Прошивка Netis N6 OpenWRT' },
        { href: '/xiaomi-ax3000t-xmir', label: 'Xiaomi AX3000 OpenWRT' },
        { href: '/keenetic', label: 'Keenetic: HydraRoute Neo' },
      ],
      footerHtml:
        'Не хотите рисковать прошивкой сами? <a href="/routers" class="font-semibold text-accent-400 hover:text-accent-300">Закажите роутер уже прошитый и настроенный</a> в нашем каталоге.',
    },
    {
      title: 'Настройка VPN',
      description: 'Подключение VLESS Reality на телефонах, ТВ, ПК и роутерах.',
      icon: 'vpn',
      links: [{ href: '/happ-android-tv', label: 'Настройка Happ на Android TV / Apple TV' }],
    },
    {
      title: 'OpenWRT',
      description: 'Гайды по установке, настройке и обходу блокировок на OpenWRT.',
      icon: 'openwrt',
      links: [
        { href: '/forkop', label: 'Установка Forkop' },
        { href: '/podkop', label: 'Установка Podkop' },
        { href: '/zapret', label: 'Установка Zapret' },
        { href: '/youtube-8k', label: 'YouTube Unblock + Zapret' },
      ],
    },
  ],
};

function resolveText(map: Record<string, string> | undefined, locale: string, fallback = '') {
  if (!map) return fallback;
  return map[locale] || map.ru || map.en || Object.values(map)[0] || fallback;
}

function mapApiCategory(cat: GuideCategoryPublic, locale: string) {
  return {
    title: resolveText(cat.title, locale),
    description: resolveText(cat.description, locale),
    icon: cat.icon,
    featured: cat.featured_page
      ? {
          href: `/${cat.featured_page.slug}`,
          label: resolveText(cat.featured_page.link_label, locale),
        }
      : null,
    links: cat.pages.map((page) => ({
      href: `/${page.slug}`,
      label: resolveText(page.link_label, locale),
    })),
    footerHtml: sanitizeMarketingHtml(resolveText(cat.footer_html || undefined, locale)),
  };
}

export default function GuidesPage() {
  const { i18n } = useTranslation();
  const locale = i18n.language.split('-')[0] || 'ru';

  const { data: hub } = useQuery({
    queryKey: ['guides-hub-public'],
    queryFn: async () => {
      try {
        return await guidesApi.getHub();
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
  });

  const kicker = hub ? resolveText(hub.kicker, locale, FALLBACK_HUB.kicker) : FALLBACK_HUB.kicker;
  const title = hub ? resolveText(hub.title, locale, FALLBACK_HUB.title) : FALLBACK_HUB.title;
  const titleHighlight = hub
    ? resolveText(hub.title_highlight, locale, FALLBACK_HUB.titleHighlight)
    : FALLBACK_HUB.titleHighlight;
  const description = hub
    ? resolveText(hub.description, locale, FALLBACK_HUB.description)
    : FALLBACK_HUB.description;
  const metaTitle = hub
    ? resolveText(hub.meta_title, locale, FALLBACK_HUB.metaTitle)
    : FALLBACK_HUB.metaTitle;
  const metaDescription = hub
    ? resolveText(hub.meta_description, locale, FALLBACK_HUB.metaDescription)
    : FALLBACK_HUB.metaDescription;

  const categories =
    hub && hub.categories.length > 0
      ? hub.categories.map((cat) => mapApiCategory(cat, locale))
      : FALLBACK_HUB.categories;

  return (
    <MarketingLayout title={metaTitle} description={metaDescription} path="/guides">
      <section className="mx-auto max-w-4xl px-4 pb-10 pt-12 text-center sm:px-6 sm:pb-14 sm:pt-16">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-500/25 bg-accent-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-accent-300">
          {kicker}
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-dark-50 sm:text-5xl">
          {title}{' '}
          <span className="bg-gradient-to-r from-accent-300 via-accent-500 to-accent-400 bg-clip-text text-transparent">
            {titleHighlight}
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-dark-300 sm:text-base">
          {description}
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {categories.map((cat) => (
            <article key={cat.title} className="bento-card flex h-full flex-col p-6 sm:p-7">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-400">
                {CATEGORY_ICONS[cat.icon] || CATEGORY_ICONS.openwrt}
              </div>
              <h2 className="mb-2 font-display text-xl font-bold text-dark-50">{cat.title}</h2>
              <p className="mb-5 text-sm leading-relaxed text-dark-400">{cat.description}</p>

              {cat.featured ? (
                <Link
                  to={cat.featured.href}
                  className="mb-4 block text-sm font-semibold text-accent-400 transition-colors hover:text-accent-300"
                >
                  {cat.featured.label}
                </Link>
              ) : null}

              <div className="flex flex-col gap-2.5 text-sm">
                {cat.links.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="text-accent-400/90 transition-colors hover:text-accent-300"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              {cat.footerHtml ? (
                <p
                  className="mt-auto border-t border-dark-700/50 pt-4 text-xs leading-relaxed text-dark-500"
                  dangerouslySetInnerHTML={{ __html: sanitizeMarketingHtml(cat.footerHtml) }}
                />
              ) : (
                <div className="mt-auto" />
              )}
            </article>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}
