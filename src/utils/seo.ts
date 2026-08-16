const SITE_ORIGIN = 'https://vpnbro.pro';

const DEFAULT_TITLE = 'VPN BRO — VPN, OpenWrt-роутеры и инструкции';
const DEFAULT_DESCRIPTION =
  'VPN BRO: быстрый VPN, готовые роутеры с OpenWrt, инструкции по Forkop, Podkop и Zapret. Подключение за минуты.';

type MetaAttr = 'name' | 'property';

function upsertMeta(attr: MetaAttr, key: string, content: string) {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
}

export type PageSeoInput = {
  title?: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
  image?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[] | null;
};

export function canonicalUrl(path = '/'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (normalized === '/') return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${normalized.replace(/\/+$/, '')}`;
}

export function setJsonLd(data: Record<string, unknown> | Record<string, unknown>[] | null | undefined) {
  const id = 'vpnbro-jsonld';
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  const script = existing instanceof HTMLScriptElement ? existing : document.createElement('script');
  script.id = id;
  script.type = 'application/ld+json';
  script.text = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}

export function applyPageSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  noIndex = false,
  image = `${SITE_ORIGIN}/pic/favicon.png`,
  jsonLd,
}: PageSeoInput = {}) {
  const url = canonicalUrl(path);
  document.title = title;

  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
  upsertLink('canonical', url);

  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:locale', 'ru_RU');
  upsertMeta('property', 'og:site_name', 'VPN BRO');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:image', image);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', image);

  if (jsonLd !== undefined) {
    setJsonLd(jsonLd);
  }
}

export { SITE_ORIGIN, DEFAULT_TITLE, DEFAULT_DESCRIPTION };
