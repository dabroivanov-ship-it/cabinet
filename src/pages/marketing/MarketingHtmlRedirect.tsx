import { Navigate, useParams } from 'react-router';
import type { MarketingPageId } from './pages';
import seoManifest from './seoManifest.json';

const MARKETING_SLUGS = new Set<string>(Object.keys(seoManifest.pages));

function isMarketingPageId(value: string): value is MarketingPageId {
  return MARKETING_SLUGS.has(value);
}

/** Legacy /slug.html → /slug (eager — no lazy chunk for crawlers / stale cache). */
export default function MarketingHtmlRedirect() {
  const params = useParams<{ pageId?: string }>();
  const id = (params.pageId || '').replace(/\.html$/i, '');
  if (!id || !isMarketingPageId(id)) {
    return <Navigate to="/" replace />;
  }
  return <Navigate to={`/${id}`} replace />;
}
