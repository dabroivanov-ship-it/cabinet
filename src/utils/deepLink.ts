export const ALLOWED_APP_SCHEMES = [
  'incy://',
  'happ://',
  'flclash://',
  'clash://',
  'clashmeta://',
  'sing-box://',
  'singbox://',
  'v2rayng://',
  'v2raytun://',
  'v2rayn://',
  'sub://',
  'shadowrocket://',
  'hiddify://',
  'streisand://',
  'quantumult://',
  'quantumult-x://',
  'surge://',
  'loon://',
  'nekobox://',
  'v2box://',
  'karing://',
  'foxray://',
  'stash://',
  'outline://',
  'npv://',
] as const;

// eslint-disable-next-line no-script-url -- intentional deny-list of dangerous URL schemes
const DANGEROUS_SCHEMES = [
  'javascript:',
  'data:',
  'vbscript:',
  'file:',
  'blob:',
  'about:',
  'intent:',
  'content:',
  'filesystem:',
];

export function isValidDeepLink(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  const lowerUrl = trimmed.toLowerCase();
  if (DANGEROUS_SCHEMES.some((scheme) => lowerUrl.startsWith(scheme))) {
    return false;
  }
  if (/^https?:\/\//i.test(trimmed)) return false;
  // Subpage configs add new clients often; any remaining custom scheme is allowed.
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
}
