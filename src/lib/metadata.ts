import type { Metadata } from 'next';
import { HOME_TITLE, HOME_TITLE_FIL } from './detailTitles';
export { HOME_TITLE, HOME_TITLE_FIL } from './detailTitles';
import { absoluteUrl, getSiteUrl } from './site-url';
import { OPEN_GRAPH_LOCALES, withLocalePrefix } from '../i18n/locale';
import type { LanguageType } from '../types';

// Centralized metadata building blocks. Every page's metadata (static
// `export const metadata` or dynamic `generateMetadata()`) should build on
// these rather than repeating the description/OG/Twitter boilerplate or
// re-deriving canonical URLs by hand.

export const SITE_NAME = 'BetterSanFernando';
export const SITE_ALTERNATE_NAME = 'Better San Fernando';

// The homepage's own title — distinct from SITE_NAME, which is the title
// template's brand suffix for every other page (`%s | BetterSanFernando`).
// A bare brand token gives search engines nothing to bind the brand to a
// place or subject, so the homepage states both explicitly.

// Truthful identity, repeated verbatim everywhere the portal describes
// itself: independent and community-run, never implying it is the official
// City Government website, an authority, or a live government integration.
export const DEFAULT_DESCRIPTION =
  'BetterSanFernando is an independent, community-run civic-information portal for the City of San Fernando, Pampanga. It is not the official City Government website.';

export const DEFAULT_OG_IMAGE_PATH = '/og-default.png';
export const DEFAULT_OG_IMAGE = {
  url: DEFAULT_OG_IMAGE_PATH,
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — Independent Civic Information Portal for the City of San Fernando, Pampanga`,
} as const;

export const DEFAULT_DESCRIPTION_FIL =
  'Ang BetterSanFernando ay isang malaya at pinatatakbo-ng-komunidad na portal ng impormasyong pampubliko para sa Lungsod ng San Fernando, Pampanga. Hindi ito ang opisyal na website ng Pamahalaang Lungsod.';

// Absolute on purpose: under the /fil metadataBase a root-relative image path
// would resolve to /fil/og-default.png, which does not exist.
const absoluteOgImage = () => ({
  ...DEFAULT_OG_IMAGE,
  url: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
});

// Google reads two-letter ISO 639-1 codes only, so Filipino is announced as
// `tl`; `fil` stays the page's own <html lang>, where it is the right tag.
export function languageAlternates(path: string) {
  const english = absoluteUrl(path);
  return {
    en: english,
    tl: absoluteUrl(withLocalePrefix(path, 'fil')),
    'x-default': english,
  };
}

export function getRootMetadata(locale: LanguageType = 'en'): Metadata {
  const path = withLocalePrefix('/', locale);
  const metadataBase = new URL(
    `${getSiteUrl()}${locale === 'fil' ? '/fil/' : '/'}`
  );
  const title = locale === 'fil' ? HOME_TITLE_FIL : HOME_TITLE;
  const description =
    locale === 'fil' ? DEFAULT_DESCRIPTION_FIL : DEFAULT_DESCRIPTION;
  return {
    metadataBase,
    title: {
      default: title,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    // No `icons` entry: favicon.ico, icon.png, and apple-icon.png under
    // src/app/ are picked up automatically by Next's file-convention icons.
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: OPEN_GRAPH_LOCALES[locale],
      title,
      description,
      url: absoluteUrl(path),
      images: [absoluteOgImage()],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
    },
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical: absoluteUrl(path),
      languages: languageAlternates('/'),
    },
  };
}

/** Plain text, or per-locale text for routes that supply Filipino copy. */
export type LocalizedText = string | Partial<Record<LanguageType, string>>;

function resolveText(
  text: LocalizedText | undefined,
  locale: LanguageType
): string | undefined {
  if (typeof text === 'string' || text === undefined) return text;
  return text[locale] ?? text.en;
}

/**
 * Metadata for one canonical, indexable page. `path` must be the page's
 * own canonical route (no query string) — every canonical URL in the app
 * is derived from this one helper via absoluteUrl(). `title` and
 * `description` may be per-locale; pass `locale` (from getLocale() in
 * generateMetadata()) to select the Filipino copy. Text missing for a
 * locale falls back to English.
 */
export function buildPageMetadata({
  title: titleText,
  description: descriptionText = DEFAULT_DESCRIPTION,
  path,
  page,
  locale = 'en',
}: {
  /** Omit only for the home page, so the root template's default title applies. */
  title?: LocalizedText;
  description?: LocalizedText;
  path: string;
  /** Clean listing pagination only; interactive query variants stay canonical to `path`. */
  page?: number;
  locale?: LanguageType;
}): Metadata {
  const title = resolveText(titleText, locale);
  const description = resolveText(descriptionText, locale);
  // Page metadata is relative to the locale-specific root metadataBase. That
  // keeps English canonical URLs at their existing paths while /fil pages
  // emit their own canonical URLs without duplicating every route module.
  const paginatedPath = page && page > 1 ? `${path}?page=${page}` : path;
  const canonical =
    paginatedPath === '/' ? './' : paginatedPath.replace(/^\//, '');
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: languageAlternates(paginatedPath),
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: OPEN_GRAPH_LOCALES[locale],
      type: 'website',
      images: [absoluteOgImage()],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
    },
  };
}

// The 9 filter/search pages (?q=, ?sort=, etc.) use buildPageMetadata()
// directly with their own base path (never the request's query string) —
// that's what makes every ?q=/?sort=/... combination canonicalize back to
// the same clean URL instead of getting its own canonical.
