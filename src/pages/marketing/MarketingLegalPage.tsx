import { useEffect } from 'react';
import { Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { brandingApi } from '../../api/branding';
import MarketingLayout from './MarketingLayout';
import { DEFAULT_LEGAL_PAGES, type LegalPageSlug } from './legalPages';

type Props = {
  slug: LegalPageSlug;
};

export default function MarketingLegalPage({ slug }: Props) {
  const fallback = DEFAULT_LEGAL_PAGES[slug];
  const { data, isError } = useQuery({
    queryKey: ['legal-page', slug],
    queryFn: () => brandingApi.getLegalPage(slug),
    staleTime: 60_000,
  });

  const page = data ?? fallback;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (isError && !data && !fallback.html) {
    return <Navigate to="/" replace />;
  }

  return (
    <MarketingLayout title={page.meta_title} description={page.meta_description} path={`/${slug}`}>
      <article className="mh-prose">
        <main className="container--narrow" style={{ padding: '44px 0 64px' }}>
          <section className="hero hero--center" style={{ padding: '0 0 18px' }}>
            <div className="container hero__grid" style={{ width: '100%' }}>
              <div>
                <div className="hero__kicker">
                  <span aria-hidden="true">{slug === 'privacy' ? '🔐' : '📄'}</span>
                  <span>{page.kicker}</span>
                </div>
                <h1 className="hero__title">
                  {page.title} <em>{page.title_highlight}</em>
                </h1>
                {page.lead ? <p className="hero__lead">{page.lead}</p> : null}
                {page.updated ? (
                  <p className="muted" style={{ margin: '10px 0 0', fontSize: 13 }}>
                    {page.updated}
                  </p>
                ) : null}
              </div>
            </div>
          </section>
          <section className="section" style={{ paddingTop: 18 }}>
            <div
              className="card"
              style={{ padding: 26 }}
              dangerouslySetInnerHTML={{ __html: page.html }}
            />
          </section>
        </main>
      </article>
    </MarketingLayout>
  );
}
