/**
 * Build-time prerender for marketing/guide pages.
 * Writes dist/{slug}.html so Caddy `try_files {path} {path}.html` serves
 * full HTML (title, description, article body) to crawlers without Puppeteer.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const contentDir = path.join(root, 'src/pages/marketing/content');
const manifestPath = path.join(root, 'src/pages/marketing/seoManifest.json');
const SITE_ORIGIN = 'https://vpnbro.pro';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applySeoHead(html, { title, description, canonical }) {
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);

  const replaceMeta = (attr, key, content) => {
    const re = new RegExp(
      `<meta\\s+${attr}=["']${key}["']\\s+content=["'][^"']*["']\\s*/?>`,
      'i',
    );
    const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;
    if (re.test(out)) out = out.replace(re, tag);
    else out = out.replace(/<\/head>/i, `    ${tag}\n  </head>`);
  };

  replaceMeta('name', 'description', description);
  replaceMeta('name', 'robots', 'index, follow');
  replaceMeta('property', 'og:title', title);
  replaceMeta('property', 'og:description', description);
  replaceMeta('property', 'og:url', canonical);
  replaceMeta('name', 'twitter:title', title);
  replaceMeta('name', 'twitter:description', description);

  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(out)) {
    out = out.replace(
      /<link\s+rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    );
  } else {
    out = out.replace(/<\/head>/i, `    <link rel="canonical" href="${escapeHtml(canonical)}" />\n  </head>`);
  }

  return out;
}

function sanitizeSeoBody(inner) {
  return String(inner)
    .replace(/<(script|iframe|object|embed|link|style|meta|base)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|iframe|object|embed|link|style|meta|base)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/<\/noscript>/gi, '')
    .replace(/<noscript/gi, '<span');
}

function injectSeoFallback(html, inner) {
  const cleaned = html.replace(
    /<div id="root">\s*<div id="prerender"[\s\S]*?<\/div>\s*<\/div>/i,
    '<div id="root"></div>',
  );
  // noscript: crawlers without JS see the article; browsers do not parse it as live DOM
  const seoBlock = `<noscript id="seo-static">${sanitizeSeoBody(inner)}</noscript>`;
  if (/id="seo-static"/i.test(cleaned)) {
    return cleaned.replace(
      /<noscript id="seo-static">[\s\S]*?<\/noscript>|<div id="seo-static"[^>]*>[\s\S]*?<\/div>/i,
      seoBlock,
    );
  }
  return cleaned.replace(/<div id="root"><\/div>/i, `<div id="root"></div>\n    ${seoBlock}`);
}

function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('[prerender] dist/index.html missing — run vite build first');
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  let count = 0;

  const render = ({ title, description, pathSlug, bodyHtml, jsonLd }) => {
    const canonical = pathSlug === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${pathSlug}`;
    let withHead = applySeoHead(template, { title, description, canonical });
    // Drop any existing JSON-LD so rebuilds don't accumulate stale domains
    withHead = withHead.replace(
      /<script\s+type=["']application\/ld\+json["']>[\s\S]*?<\/script>\s*/gi,
      '',
    );
    if (jsonLd) {
      const tag = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
      withHead = withHead.replace(/<\/head>/i, `    ${tag}\n  </head>`);
    }
    return injectSeoFallback(withHead, bodyHtml);
  };

  // Homepage: lightweight crawlable blurb (React replaces on hydrate)
  const homeBody = `
<section style="max-width:48rem;margin:2rem auto;padding:1.5rem;color:#e5e7eb;font-family:system-ui,sans-serif">
  <h1>${escapeHtml(manifest.home.title)}</h1>
  <p>${escapeHtml(manifest.home.description)}</p>
  <ul>
    <li><a href="/guides">Инструкции</a></li>
    <li><a href="/routers">VPN-роутеры</a></li>
    <li><a href="/forkop">Установка Forkop</a></li>
    <li><a href="/podkop">Установка Podkop</a></li>
    <li><a href="/login">Личный кабинет</a></li>
  </ul>
  <h2>Частые вопросы</h2>
  <details open><summary>Как получить бесплатный тест?</summary><p>Откройте Telegram-бота VPN BRO или кабинет — 3 дня теста без карты.</p></details>
  <details><summary>Чем можно оплатить?</summary><p>Картой и другими способами в кабинете. Ключ появляется сразу после оплаты.</p></details>
  <details><summary>Есть ли возврат?</summary><p>Да, в течение 90 дней по условиям оферты.</p></details>
</section>`;
  fs.writeFileSync(
    path.join(distDir, 'index.html'),
    render({
      title: manifest.home.title,
      description: manifest.home.description,
      pathSlug: '/',
      bodyHtml: homeBody,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'VPN BRO',
          url: 'https://vpnbro.pro/',
          logo: 'https://vpnbro.pro/pic/favicon.png',
          sameAs: ['https://t.me/brovless'],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Как получить бесплатный тест?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Откройте Telegram-бота VPN BRO или кабинет — 3 дня теста без карты.',
              },
            },
            {
              '@type': 'Question',
              name: 'Чем можно оплатить?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Картой и другими способами в кабинете. Ключ появляется сразу после оплаты.',
              },
            },
            {
              '@type': 'Question',
              name: 'Есть ли возврат?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Да, в течение 90 дней по условиям оферты.',
              },
            },
          ],
        },
      ],
    }),
    'utf8',
  );
  count += 1;

  const skipPrerender = new Set(['privacy', 'offer']);

  for (const [slug, meta] of Object.entries(manifest.pages)) {
    if (skipPrerender.has(slug)) {
      console.log(`[prerender] skip ${slug}: dynamic legal page (branding API)`);
      continue;
    }
    const filePath = path.join(contentDir, meta.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`[prerender] skip ${slug}: missing ${meta.file}`);
      continue;
    }
    const article = fs.readFileSync(filePath, 'utf8');
    const body = `<main class="mh-prose" style="max-width:56rem;margin:0 auto;padding:1.5rem;color:#e5e7eb">${article}</main>`;
    const html = render({
      title: meta.title,
      description: meta.description,
      pathSlug: slug,
      bodyHtml: body,
    });
    fs.writeFileSync(path.join(distDir, `${slug}.html`), html, 'utf8');
    count += 1;
  }

  console.log(`[prerender] wrote ${count} HTML page(s) to dist/`);
}

main();
