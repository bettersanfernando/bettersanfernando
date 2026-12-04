import type { MetadataRoute } from 'next';
import { absoluteUrl } from '../lib/site-url';

// Search engines, AI answer crawlers, and link-preview fetchers stay allowed.
// OAI-SearchBot (ChatGPT Search) is allowed while GPTBot (OpenAI training) is
// blocked: blocking one must never collaterally block the other.
// SEO-tool crawlers that send no search traffic are blocked alongside the
// thin, request-only /search surface (which also has its own noindex robots
// meta). No asset paths are blocked: /_next/static, /assets, and the icon
// files must stay crawlable for render-based and favicon indexing.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: '/search' },
      { userAgent: 'Googlebot', allow: '/' },
      { userAgent: 'Bingbot', allow: '/' },
      { userAgent: 'OAI-SearchBot', allow: '/' },
      { userAgent: 'GPTBot', disallow: '/' },
      { userAgent: 'SemrushBot', disallow: '/' },
      { userAgent: 'AhrefsBot', disallow: '/' },
      { userAgent: 'MJ12bot', disallow: '/' },
      { userAgent: 'DotBot', disallow: '/' },
      { userAgent: 'DataForSeoBot', disallow: '/' },
      { userAgent: 'BLEXBot', disallow: '/' },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
