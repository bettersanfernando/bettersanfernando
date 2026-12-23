import { absoluteUrl, getSiteUrl } from './site-url';
import { footerNavigation } from '../data/navigation';
import { withLocalePrefix } from '../i18n/locale';
import type { LanguageType } from '../types';
import {
  SITE_NAME,
  SITE_ALTERNATE_NAME,
  DEFAULT_DESCRIPTION,
  DEFAULT_DESCRIPTION_FIL,
} from './metadata';

const SOCIAL_PROFILES = footerNavigation.socialLinks.map(({ href }) => href);

// Safe JSON-LD serialization: JSON.stringify can legally produce a
// `</script>` (or `<!--`) substring if a source field contains one, which
// would break out of the surrounding <script> tag and inject HTML/script
// into the page. Escaping `<` as `<` (valid inside a JSON string,
// invisible to JSON-LD consumers) neutralizes that without touching any
// other character.
function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Renders one JSON-LD <script> tag. Always pass data through this component
 *  — never dangerouslySetInnerHTML a JSON.stringify() result directly. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }}
    />
  );
}

/**
 * Site-wide Organization + WebSite structured data, rendered once in the
 * root layout as a single `@graph`. Organization is used deliberately —
 * never GovernmentOrganization — because BetterSanFernando is an
 * independent community project, not the City Government. `sameAs` lists
 * only BetterSanFernando's own profiles, the same ones the footer links to.
 */
export function OrganizationWebSiteJsonLd({
  locale = 'en',
}: {
  locale?: LanguageType;
}) {
  const organizationId = absoluteUrl('/#organization');
  const rootUrl = absoluteUrl(withLocalePrefix('/', locale));
  const description =
    locale === 'fil' ? DEFAULT_DESCRIPTION_FIL : DEFAULT_DESCRIPTION;
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': organizationId,
            name: SITE_NAME,
            alternateName: SITE_ALTERNATE_NAME,
            url: absoluteUrl('/'),
            logo: {
              '@type': 'ImageObject',
              url: absoluteUrl('/logo-512.png'),
              width: 512,
              height: 512,
            },
            description,
            sameAs: SOCIAL_PROFILES,
          },
          {
            '@type': 'WebSite',
            '@id': `${rootUrl}#website`,
            name: SITE_NAME,
            // In order of preference; Google suggests the domain as a fallback.
            alternateName: [SITE_ALTERNATE_NAME, new URL(getSiteUrl()).host],
            url: rootUrl,
            description,
            inLanguage: locale === 'fil' ? 'fil-PH' : 'en',
            publisher: { '@id': organizationId },
          },
        ],
      }}
    />
  );
}

export interface BreadcrumbEntry {
  label: string;
  href?: string;
}

/**
 * BreadcrumbList structured data matching the visible Breadcrumbs.next
 * trail exactly — same labels, same order, same hrefs. The last (current
 * page) entry commonly has no href in the visible trail; BreadcrumbList
 * still requires an `item` URL for every position, so the current page's
 * own canonical path is used for it.
 */
export function BreadcrumbListJsonLd({
  items,
  currentPath,
}: {
  items: readonly BreadcrumbEntry[];
  currentPath: string;
}) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.label,
          item: absoluteUrl(item.href ?? currentPath),
        })),
      }}
    />
  );
}
