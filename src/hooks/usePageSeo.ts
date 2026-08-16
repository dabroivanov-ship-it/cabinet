import { useEffect } from 'react';
import { applyPageSeo, setJsonLd, type PageSeoInput } from '@/utils/seo';

/** Apply document title / description / canonical / OG for public pages. */
export function usePageSeo(seo: PageSeoInput) {
  const { title, description, path, noIndex, image, jsonLd } = seo;

  useEffect(() => {
    applyPageSeo({ title, description, path, noIndex, image, jsonLd });
    return () => {
      if (jsonLd) setJsonLd(null);
    };
  }, [title, description, path, noIndex, image, jsonLd]);
}
