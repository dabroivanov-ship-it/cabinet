import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { brandingApi } from '@/api/branding';
import MarketingLayout from './MarketingLayout';
import { sanitizeMarketingHtml } from '@/utils/sanitizeMarketingHtml';
import { DEFAULT_LEGAL_PAGES, type LegalPageSlug } from './legalPages';

type Props = {
  slug: LegalPageSlug;
};

export default function MarketingLegalPage({ slug }: Props) {
  const fallback = DEFAULT_LEGAL_PAGES[slug];

  const { data } = useQuery({
    queryKey: ['branding', 'legal', slug],
    queryFn: () => brandingApi.getLegalPage(slug),
    staleTime: 60_000,
    retry: 1,
  });

  const page = data ?? fallback;

  const html = useMemo(
    () => sanitizeMarketingHtml(page.html || fallback.html),
    [page.html, fallback.html],
  );

  const pageTitle = `${page.title || fallback.title} ${page.title_highlight || fallback.title_highlight}`.trim();

  return (
    <MarketingLayout
      title={page.meta_title || pageTitle}
      description={page.meta_description || fallback.meta_description}
      path={`/${slug}`}
    >
      <article className="mh-prose">
        <main className="container--narrow" style={{ padding: '44px 0 64px' }}>
          <section className="hero hero--center" style={{ padding: '0 0 18px' }}>
            <div className="container hero__grid" style={{ width: '100%' }}>
              <div>
                <div className="hero__kicker">
                  <span aria-hidden="true">{slug === 'privacy' ? '🔐' : '📄'}</span>
                  <span>{page.kicker || fallback.kicker}</span>
                </div>
                <h1 className="hero__title">
                  {page.title || fallback.title}{' '}
                  <span>{page.title_highlight || fallback.title_highlight}</span>
                </h1>
                {page.lead || fallback.lead ? (
                  <p className="hero__lead">{page.lead || fallback.lead}</p>
                ) : null}
              </div>
            </div>
          </section>
          <section className="section" style={{ paddingTop: 18 }}>
            <div
              className="card"
              style={{ padding: 26 }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
            {page.updated || fallback.updated ? (
              <p className="muted" style={{ marginTop: 16 }}>
                {page.updated || fallback.updated}
              </p>
            ) : null}
          </section>
        </main>
      </article>
    </MarketingLayout>
  );
}
