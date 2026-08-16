export const ALLOWED_APP_SCHEMES = [
  'incy://',
  'happ://',
  'flclash://',
  'clash://',
  'sing-box://',
  'v2rayng://',
  'sub://',
  'shadowrocket://',
  'hiddify://',
  'streisand://',
  'quantumult://',
  'surge://',
  'loon://',
  'nekobox://',
  'v2box://',
] as const;

// eslint-disable-next-line no-script-url -- intentional deny-list of dangerous URL schemes
const DANGEROUS_SCHEMES = ['javascript:', 'data:', 'vbscript:', 'file:'];

export function isValidDeepLink(url: string | undefined): boolean {
  if (!url) return false;
  const lowerUrl = url.toLowerCase().trim();
  if (DANGEROUS_SCHEMES.some((scheme) => lowerUrl.startsWith(scheme))) {
    return false;
  }
  return ALLOWED_APP_SCHEMES.some((scheme) => lowerUrl.startsWith(scheme));
}
