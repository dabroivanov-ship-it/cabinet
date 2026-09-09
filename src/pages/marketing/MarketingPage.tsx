import { useCallback, useEffect, useMemo, useRef, type MouseEvent as ReactMouseEvent } from 'react';
import { Navigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { guidesApi } from '../../api/guides';
import MarketingLayout from './MarketingLayout';
import MarketingLegalPage from './MarketingLegalPage';
import { MARKETING_CONTENT, MARKETING_DESCRIPTIONS, MARKETING_TITLES } from './contentMap';
import type { MarketingPageId } from './pages';
import { needsFontAwesome, sanitizeMarketingHtml } from '@/utils/sanitizeMarketingHtml';

const FA_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';

function isMarketingPageId(value: string): value is keyof typeof MARKETING_CONTENT {
  return value in MARKETING_CONTENT;
}

function resolveText(map: Record<string, string> | undefined, locale: string, fallback = '') {
  if (!map) return fallback;
  return map[locale] || map.ru || map.en || Object.values(map)[0] || fallback;
}

async function copyText(text: string): Promise<boolean> {
  if (!text) return false;

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall through */
    }
  }

  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '0';
  ta.style.left = '0';
  ta.style.width = '1px';
  ta.style.height = '1px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  ta.setSelectionRange(0, ta.value.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

function extractCodeNearButton(btn: HTMLElement): string {
  const explicit = btn.getAttribute('data-copy-text')?.trim();
  if (explicit) return explicit;

  const wrap = btn.closest('.mh-code, .relative');
  if (wrap) {
    const fromWrap = wrap.querySelector('code')?.textContent?.trim() || wrap.querySelector('pre')?.textContent?.trim() || '';
    if (fromWrap) return fromWrap;
  }

  const prev = btn.previousElementSibling;
  if (prev) {
    const fromPrev =
      prev.querySelector('code')?.textContent ||
      (prev.matches('code, pre') ? prev.textContent : '') ||
      '';
    if (fromPrev.trim()) return fromPrev.trim();
  }

  return (btn.parentElement?.querySelector('code, pre')?.textContent || '').trim();
}

function prepareCopyButtons(root: HTMLElement) {
  root.querySelectorAll('.mh-code').forEach((wrap) => {
    const code = wrap.querySelector('code')?.textContent?.trim() || wrap.querySelector('pre')?.textContent?.trim() || '';
    wrap.querySelectorAll<HTMLElement>('.copy-btn, [data-copy-btn]').forEach((btn) => {
      if (!btn.getAttribute('type')) btn.setAttribute('type', 'button');
      if (!btn.getAttribute('data-copy-text') && code) btn.setAttribute('data-copy-text', code);
    });
  });
}

function flashButton(btn: HTMLElement, label: string, className?: string) {
  const prev = btn.textContent || 'Копировать';
  btn.textContent = label;
  if (className) btn.classList.add(className);
  window.setTimeout(() => {
    btn.textContent = prev;
    if (className) btn.classList.remove(className);
  }, 1800);
}

export default function MarketingPage({ pageId }: { pageId?: MarketingPageId }) {
  const params = useParams<{ pageId?: string }>();
  const id = pageId ?? params.pageId;
  const isLegalPage = id === 'privacy' || id === 'offer';
  const articleRef = useRef<HTMLElement>(null);
  const { i18n } = useTranslation();
  const locale = i18n.language.split('-')[0] || 'ru';

  const { data: apiPage, isLoading } = useQuery({
    queryKey: ['guide-page-public', id],
    queryFn: async () => {
      try {
        return await guidesApi.getPageBySlug(id!);
      } catch {
        return null;
      }
    },
    enabled: Boolean(id) && !isLegalPage,
    staleTime: 60_000,
  });

  const staticFallback = id && isMarketingPageId(id);
  const htmlContent = useMemo(() => {
    const raw =
      resolveText(apiPage?.content, locale) || (staticFallback ? MARKETING_CONTENT[id] : '');
    return sanitizeMarketingHtml(raw);
  }, [apiPage?.content, locale, staticFallback, id]);
  const pageTitle =
    resolveText(apiPage?.meta_title, locale) ||
    resolveText(apiPage?.title, locale) ||
    (staticFallback ? MARKETING_TITLES[id] : 'VPN BRO');
  const pageDescription =
    resolveText(apiPage?.meta_description, locale) ||
    (staticFallback ? MARKETING_DESCRIPTIONS[id] : '');

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!needsFontAwesome(htmlContent)) return;
    if (document.querySelector('link[data-mh-fa="1"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = FA_CSS;
    link.media = 'print';
    link.onload = () => {
      link.media = 'all';
    };
    link.dataset.mhFa = '1';
    document.head.appendChild(link);
  }, [id, htmlContent]);

  useEffect(() => {
    if (articleRef.current) prepareCopyButtons(articleRef.current);
  }, [id, htmlContent]);

  const handleContentClick = useCallback(async (event: ReactMouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest('.copy-btn, [data-copy-btn]') as HTMLElement | null;
    if (!btn) return;

    event.preventDefault();
    event.stopPropagation();

    const text = extractCodeNearButton(btn);
    if (!text) {
      flashButton(btn, 'Нет кода');
      return;
    }

    const ok = await copyText(text);
    flashButton(btn, ok ? 'Скопировано!' : 'Ошибка', ok ? 'copied' : undefined);
  }, []);

  if (isLegalPage) {
    return <MarketingLegalPage slug={id} />;
  }

  if (!id) {
    return <Navigate to="/" replace />;
  }

  const hasStatic = isMarketingPageId(id);
  if (isLoading) {
    return (
      <MarketingLayout title={pageTitle} description={pageDescription} path={`/${id}`}>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-dark-400">
          Загрузка…
        </div>
      </MarketingLayout>
    );
  }
  if (!hasStatic && !apiPage) {
    return <Navigate to="/" replace />;
  }

  if (!htmlContent) {
    return <Navigate to="/guides" replace />;
  }

  return (
    <MarketingLayout title={pageTitle} description={pageDescription} path={`/${id}`}>
      <article
        ref={articleRef}
        className="mh-prose"
        onClick={handleContentClick}
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    </MarketingLayout>
  );
}
