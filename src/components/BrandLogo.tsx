import { useState } from 'react';

import { cn } from '@/lib/utils';

interface BrandLogoProps {
  appName: string;
  logoLetter: string;
  hasCustomLogo: boolean;
  logoUrl: string | null;
  className?: string;
  imageClassName?: string;
}

/** Shared branding logo used by both public and authenticated pages. */
export default function BrandLogo({
  appName,
  logoLetter,
  hasCustomLogo,
  logoUrl,
  className,
  imageClassName,
}: BrandLogoProps) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const showImage = hasCustomLogo && !!logoUrl;
  const loaded = showImage && loadedUrl === logoUrl;

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-linear-lg border border-dark-700/50 bg-dark-800/80',
        className,
      )}
    >
      <span
        className={cn(
          'absolute font-bold text-accent-400 transition-opacity duration-200',
          showImage && loaded ? 'opacity-0' : 'opacity-100',
        )}
        aria-hidden={showImage && loaded}
      >
        {logoLetter}
      </span>
      {showImage && (
        <img
          src={logoUrl}
          alt={appName || 'Logo'}
          className={cn(
            'absolute h-full w-full object-contain transition-opacity duration-200',
            loaded ? 'opacity-100' : 'opacity-0',
            imageClassName,
          )}
          onLoad={() => setLoadedUrl(logoUrl)}
        />
      )}
    </div>
  );
}
