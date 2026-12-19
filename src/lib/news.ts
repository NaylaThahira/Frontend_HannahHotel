import DOMPurify from 'isomorphic-dompurify';

export interface NewsArticle {
  id: number;
  location: 'padang' | 'painan';
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: string;
  imageUrl?: string | null;
  author?: string | null;
  views?: number;
  isPublished?: boolean;
  publishedAt: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Returns updatedAt when the article was modified after publication,
 * otherwise returns publishedAt (single clean date without extra labels).
 */
export function getArticleDisplayDate(article: Pick<NewsArticle, 'publishedAt' | 'updatedAt'>): string {
  if (article.updatedAt && article.publishedAt) {
    const pubMs = new Date(article.publishedAt).getTime();
    const updMs = new Date(article.updatedAt).getTime();
    if (!Number.isNaN(pubMs) && !Number.isNaN(updMs) && updMs - pubMs > 60_000) {
      return article.updatedAt;
    }
  }
  return article.publishedAt;
}

const NEWS_ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
  'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'hr', 'a',
];

const NEWS_ALLOWED_ATTR = ['href', 'target', 'rel', 'style'];

export function sanitizeNewsHtml(html: string): string {
  if (!html) return '';
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: NEWS_ALLOWED_TAGS,
    ALLOWED_ATTR: NEWS_ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'form', 'input'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

export function formatNewsDate(dateInput?: string | null): string {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function stripHtmlTags(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function estimateReadMinutes(content?: string | null): number {
  const plain = stripHtmlTags(content);
  if (!plain) return 1;
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes news content to sanitized HTML safe for rendering via dangerouslySetInnerHTML.
 */
export function normalizeNewsContentToHtml(raw?: string | null): string {
  if (!raw || !raw.trim()) return '';
  const trimmed = raw.trim();
  const hasHtmlBlocks = /<(p|h[1-6]|ul|ol|li|blockquote|hr|div|br)\b/i.test(trimmed);
  const candidate = hasHtmlBlocks
    ? trimmed
    : trimmed
        .split(/\n{2,}/)
        .map((para) => para.trim())
        .filter(Boolean)
        .map((para) => `<p>${escapeHtml(para).replace(/\n/g, '<br />')}</p>`)
        .join('');
  return sanitizeNewsHtml(candidate);
}

export function slugifyPreview(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}
