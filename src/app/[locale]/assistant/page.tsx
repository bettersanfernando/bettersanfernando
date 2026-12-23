import Assistant from './Assistant';

import Breadcrumbs from '../../../components/ui/Breadcrumbs';
import { PageMessages } from '../../../components/i18n/PageMessages';
import { getPageT } from '../../../i18n/server';
import { buildPageMetadata } from '../../../lib/metadata';

export const dynamicParams = false;

export async function generateMetadata() {
  const { t, locale } = await getPageT('assistant');
  return buildPageMetadata({
    title: t('Ask BetterSanFernando'),
    description: t(
      'Ask about City of San Fernando, Pampanga services, requirements, offices, barangays, and projects in English, Filipino, or Taglish. Every answer links to its published record.'
    ),
    path: '/assistant',
    locale,
  });
}

export default async function AssistantPage() {
  const { t, messages } = await getPageT('assistant');
  return (
    <main className="flex-grow bg-white">
      <div className="container mx-auto px-4 pb-[104px] pt-6 sm:pb-[116px] sm:pt-8 lg:pb-32">
        <Breadcrumbs
          className="mb-7 sm:mb-8"
          items={[
            { label: t('Home'), href: '/' },
            { label: t('Ask BetterSanFernando') },
          ]}
        />
        <div className="mx-auto max-w-[780px]">
          <header>
            <p className="text-eyebrow text-[#0066EB]">{t('AI ASSISTANT')}</p>
            <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.02em] text-gray-950 sm:text-[38px]">
              {t('Ask BetterSanFernando')}
            </h1>
            <p className="mt-2.5 max-w-[620px] text-sm leading-6 text-gray-700 sm:text-base">
              {t(
                'Ask in English, Filipino, or Taglish. Answers come from the records published on this site, with links so you can check them.'
              )}
            </p>
          </header>
          <PageMessages messages={messages}>
            <Assistant />
          </PageMessages>
        </div>
      </div>
    </main>
  );
}
