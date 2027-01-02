import type { Metadata } from 'next';
import NotFoundView from '../../components/layout/NotFoundView';
import { getPageT, type PageT } from '../../i18n/server';

// Record fallbacks use this boundary; global-not-found reuses it for unmatched URLs.
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getPageT('not-found');
  return {
    title: t('Page not found'),
    robots: { index: false, follow: true },
  };
}

const RECOVERY_ACTIONS = (t: PageT) =>
  [
    {
      href: '/search',
      label: t('Search BetterSanFernando'),
      primary: true,
    },
    {
      href: '/',
      label: t('Return home'),
      primary: false,
    },
  ] as const;

const EXPLORATION_DESTINATIONS = (t: PageT) =>
  [
    {
      href: '/services',
      title: t('Services'),
      description: t(
        'Browse published procedures, requirements, fees, and processing information.'
      ),
    },
    {
      href: '/projects',
      title: t('Projects'),
      description: t(
        'Explore published municipal project records and supporting evidence.'
      ),
    },
    {
      href: '/government',
      title: t('Government'),
      description: t(
        'Find City offices, contacts, hotlines, and government information.'
      ),
    },
    {
      href: '/barangays',
      title: t('Barangays'),
      description: t('Explore San Fernando’s published barangay information.'),
    },
  ] as const;

export default async function NotFound() {
  const { t } = await getPageT('not-found');
  const [primaryAction, secondaryAction] = RECOVERY_ACTIONS(t);

  return (
    <NotFoundView
      title={t('We couldn’t find that page.')}
      body={t(
        'The address may have changed, the page may no longer be published, or the record may not be part of BetterSanFernando’s current public collection.'
      )}
      primaryAction={primaryAction}
      secondaryAction={secondaryAction}
      exploreLabel={t('KEEP EXPLORING')}
      destinations={EXPLORATION_DESTINATIONS(t)}
    />
  );
}
