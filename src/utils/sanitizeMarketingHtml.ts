import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'p',
  'br',
  'b',
  'i',
  'u',
  'strong',
  'em',
  'a',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'code',
  'pre',
  'span',
  'div',
  'section',
  'article',
  'main',
  'nav',
  'button',
  'img',
  'figure',
  'figcaption',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'details',
  'summary',
];

const ALLOWED_ATTR = [
  'href',
  'target',
  'rel',
  'class',
  'id',
  'type',
  'src',
  'alt',
  'loading',
  'width',
  'height',
  'aria-hidden',
  'aria-label',
  'aria-labelledby',
  'data-copy-btn',
  'data-copy-text',
];

const purify = DOMPurify(window);

purify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    const href = node.getAttribute('href') || '';
    if (/^\s*javascript:/i.test(href)) {
      node.removeAttribute('href');
    }
  }
});

export function sanitizeMarketingHtml(html: string): string {
  if (!html) return '';
  return purify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: true,
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'link', 'style', 'meta', 'base', 'form'],
  });
}

export function needsFontAwesome(html: string): boolean {
  return /\bfa[srlb]?\b|\bfa-/.test(html);
}
