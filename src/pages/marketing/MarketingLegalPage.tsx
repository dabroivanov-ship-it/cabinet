import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { infoPagesApi, type ReplacesTab } from '../../api/infoPages';
import MarketingLayout from './MarketingLayout';
import { sanitizeMarketingHtml } from '@/utils/sanitizeMarketingHtml';

type LegalTab = Extract<ReplacesTab, 'privacy' | 'offer'>;

type Props = {
  slug: LegalTab;
};

function localeText(map: Record<string, string> | undefined, locale: string): string {
  if (!map) return '';
  return map[locale] || map.ru || map.en || Object.values(map)[0] || '';
}

export default function MarketingLegalPage({ slug }: Props) {
  const { i18n, t } = useTranslation();
  const locale = i18n.language.split('-')[0] || 'ru';

  const { data: page, isLoading } = useQuery({
    queryKey: ['info-pages', 'for-tab', slug],
    queryFn: () => infoPagesApi.getForTab(slug),
    staleTime: 60_000,
  });

  const title = localeText(page?.title, locale);
  const html = useMemo(
    () => sanitizeMarketingHtml(localeText(page?.content, locale)),
    [page, locale],
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const fallbackTitle =
    slug === 'privacy'
      ? t('info.privacy', 'Политика конфиденциальности')
      : t('info.offer', 'Публичная оферта');
  const pageTitle = title || fallbackTitle;

  if (isLoading) {
    return (
      <MarketingLayout title={pageTitle} path={`/${slug}`}>
        <main className="container--narrow" style={{ padding: '44px 0 64px' }}>
          <p className="muted" style={{ textAlign: 'center' }}>
            {t('common.loading', 'Загрузка…')}
          </p>
        </main>
      </MarketingLayout>
    );
  }

  if (!page || !html) {
    return (
      <MarketingLayout title={pageTitle} path={`/${slug}`}>
        <article className="mh-prose">
          <main className="container--narrow" style={{ padding: '44px 0 64px' }}>
            <section className="hero hero--center" style={{ padding: '0 0 18px' }}>
              <div className="container hero__grid" style={{ width: '100%' }}>
                <h1 className="hero__title">{pageTitle}</h1>
                <p className="hero__lead">{t('info.noContent', 'Нет контента')}</p>
              </div>
            </section>
          </main>
        </article>
      </MarketingLayout>
    );
  }

  return (
    <MarketingLayout title={pageTitle} path={`/${slug}`}>
      <article className="mh-prose">
        <main className="container--narrow" style={{ padding: '44px 0 64px' }}>
          <section className="hero hero--center" style={{ padding: '0 0 18px' }}>
            <div className="container hero__grid" style={{ width: '100%' }}>
              <div>
                <div className="hero__kicker">
                  <span aria-hidden="true">{slug === 'privacy' ? '🔐' : '📄'}</span>
                  <span>{t('info.legalDocument', 'Документ')}</span>
                </div>
                <h1 className="hero__title">{title}</h1>
              </div>
            </div>
          </section>
          <section className="section" style={{ paddingTop: 18 }}>
            <div
              className="card"
              style={{ padding: 26 }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </section>
        </main>
      </article>
    </MarketingLayout>
  );
}
