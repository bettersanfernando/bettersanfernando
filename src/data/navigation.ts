import type {
  NavigationDestination,
  NavigationIcon,
  NavigationId,
  NavigationItem,
} from '../types';

const destinationPresentation = {
  businessServices: ['briefcase', 'businessServices'],
  permitsLicenses: ['file-check', 'permitsLicenses'],
  employment: ['users', 'employment'],
  healthServices: ['heart-pulse', 'healthServices'],
  educationServices: ['graduation-cap', 'educationServices'],
  assistancePrograms: ['hand-heart', 'assistancePrograms'],
  socialWelfare: ['users', 'socialWelfare'],
  seniorCitizens: ['users', 'seniorCitizens'],
  pwdServices: ['accessibility', 'pwdServices'],
  youthServices: ['users', 'youthServices'],
  hotlines: ['phone', 'hotlines'],
  infrastructurePublicWorks: ['construction', 'infrastructurePublicWorks'],
  housingLandUse: ['building', 'housingLandUse'],
  utilitiesWater: ['droplet', 'utilitiesWater'],
  propertyTaxes: ['receipt', 'propertyTaxes'],
  agriculture: ['wheat', 'agriculture'],
  environment: ['leaf', 'environment'],
  civilRegistry: ['file-text', 'civilRegistry'],
  emergencyInformation: ['triangle-alert', 'emergencyInformation'],
  allCityProjects: ['list-checks', 'allCityProjects'],
  projectMap: ['map', 'projectMap'],
  procurementOverview: ['shopping-cart', 'procurementOverview'],
  bidResults: ['scale', 'bidResults'],
  contractsAwards: ['file-check', 'contractsAwards'],
  evidenceSources: ['shield-check', 'evidenceSources'],
  projectDataSources: ['database', 'projectDataSources'],
  projectMethodology: ['file-text', 'projectMethodology'],
  projectStatistics: ['chart', 'projectStatistics'],
  spendingStatistics: ['wallet', 'spendingStatistics'],
  procurementStatistics: ['chart', 'procurementStatistics'],
  governmentOverview: ['landmark', 'governmentOverview'],
  cityStructure: ['network', 'cityStructure'],
  contactCity: ['phone', 'contactCity'],
  cityOffices: ['building', 'cityOffices'],
  executiveOrders: ['file-text', 'executiveOrders'],
  ordinances: ['file-text', 'ordinances'],
  resolutions: ['file-check', 'resolutions'],
  officialDocuments: ['file-text', 'officialDocuments'],
  hotlinesContacts: ['phone', 'hotlinesContacts'],
  barangayContacts: ['users', 'barangayContacts'],
  officialGovernmentLinks: ['external-link', 'officialGovernmentLinks'],
  fullDisclosureReports: ['file-check', 'fullDisclosureReports'],
  financialTransparency: ['wallet', 'financialTransparency'],
  nationalBudget2027: ['landmark', 'nationalBudget2027'],
  dataSources: ['database', 'dataSources'],
  methodology: ['file-text', 'methodology'],
  howWeVerify: ['shield-check', 'howWeVerify'],
  dataLimitations: ['triangle-alert', 'dataLimitations'],
  statisticsOverview: ['chart', 'statisticsOverview'],
  cityProfile: ['landmark', 'cityProfile'],
  populationDemographics: ['users', 'populationDemographics'],
  barangayDirectory: ['map', 'barangayDirectory'],
  demographicsStatistics: ['users', 'demographicsStatistics'],
  governmentStatisticsPage: ['landmark', 'governmentStatisticsPage'],
  publicRecordsStatistics: ['library', 'publicRecordsStatistics'],
  legislationStatistics: ['scale', 'legislationStatistics'],
} as const satisfies Record<string, readonly [NavigationIcon, string]>;

type NavigationDestinationInput = Omit<
  NavigationDestination,
  'descriptionKey' | 'icon'
> & {
  labelKey: `navigation.items.${keyof typeof destinationPresentation}`;
};

type NavigationItemInput = Omit<NavigationItem, 'sections'> & {
  sections?: Array<{
    labelKey: string;
    items: NavigationDestinationInput[];
  }>;
};

function addDestinationPresentation(
  destination: NavigationDestinationInput
): NavigationDestination {
  const itemKey = destination.labelKey.replace(
    'navigation.items.',
    ''
  ) as keyof typeof destinationPresentation;
  const [icon, descriptionName] = destinationPresentation[itemKey];

  return {
    ...destination,
    descriptionKey: `navigation.descriptions.${descriptionName}`,
    icon,
  };
}

const navigationStructure = [
  {
    id: 'home',
    labelKey: 'navigation.topLevel.home',
    href: '/',
    activePathPrefixes: ['/'],
  },
  {
    id: 'services',
    labelKey: 'navigation.topLevel.services',
    href: '/services',
    activePathPrefixes: ['/services'],
    sections: [
      {
        labelKey: 'navigation.sections.businessOpportunity',
        items: [
          {
            labelKey: 'navigation.items.businessServices',
            href: '/services/business',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.employment',
            href: '/services/employment',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.educationServices',
            href: '/services/education',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.agriculture',
            href: '/services/agriculture-fisheries',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.healthCommunitySupport',
        items: [
          {
            labelKey: 'navigation.items.healthServices',
            href: '/services/health-services',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.assistancePrograms',
            href: '/services/assistance-programs',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.socialWelfare',
            href: '/services/social-welfare',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.emergencyInformation',
            href: '/services/disaster-preparedness',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.peopleCivicServices',
        items: [
          {
            labelKey: 'navigation.items.seniorCitizens',
            href: '/services/senior-citizens',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.pwdServices',
            href: '/services/pwd-services',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.youthServices',
            href: '/services/youth-services',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.civilRegistry',
            href: '/services/civil-registry',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.propertyTaxes',
            href: '/services/property-taxes',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.infrastructureEnvironment',
        items: [
          {
            labelKey: 'navigation.items.infrastructurePublicWorks',
            href: '/services/infrastructure-public-works',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.housingLandUse',
            href: '/services/housing-land-use',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.utilitiesWater',
            href: '/services/utilities-water',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.environment',
            href: '/services/environment',
            kind: 'real',
          },
        ],
      },
    ],
  },
  {
    id: 'projects',
    labelKey: 'navigation.topLevel.projects',
    href: '/projects',
    activePathPrefixes: [
      '/projects',
      '/procurement',
      '/statistics/project-spending',
      '/statistics/projects',
      '/statistics/procurement',
    ],
    sections: [
      {
        labelKey: 'navigation.sections.cityProjects',
        items: [
          {
            labelKey: 'navigation.items.allCityProjects',
            href: '/projects/city-projects',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.projectMap',
            href: '/projects/map',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.spendingStatistics',
            href: '/statistics/project-spending',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.procurement',
        items: [
          {
            labelKey: 'navigation.items.procurementOverview',
            href: '/procurement',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.bidResults',
            href: '/procurement/bid-results',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.contractsAwards',
            href: '/procurement/contracts',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.procurementStatistics',
            href: '/statistics/procurement',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.evidenceInsights',
        items: [
          {
            labelKey: 'navigation.items.evidenceSources',
            href: '/projects/sources',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.projectMethodology',
            href: '/projects/methodology',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.projectStatistics',
            href: '/statistics/projects',
            kind: 'real',
          },
        ],
      },
    ],
  },
  {
    id: 'government',
    labelKey: 'navigation.topLevel.government',
    href: '/government',
    activePathPrefixes: ['/government', '/legislation'],
    sections: [
      {
        labelKey: 'navigation.sections.cityGovernment',
        items: [
          {
            labelKey: 'navigation.items.governmentOverview',
            href: '/government',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.cityOffices',
            href: '/government/offices',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.contactCity',
            href: '/government/contact',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.legislation',
        items: [
          {
            labelKey: 'navigation.items.executiveOrders',
            href: '/legislation/executive-orders',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.ordinances',
            href: '/legislation/ordinances',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.resolutions',
            href: '/legislation/resolutions',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.publicInformation',
        items: [
          {
            labelKey: 'navigation.items.hotlinesContacts',
            href: '/government/hotlines',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.barangayContacts',
            href: '/government/barangay-contacts',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.officialGovernmentLinks',
            href: '/government/links',
            kind: 'real',
          },
        ],
      },
    ],
  },
  {
    id: 'transparency',
    labelKey: 'navigation.topLevel.transparency',
    href: '/transparency',
    activePathPrefixes: ['/transparency', '/statistics', '/barangays'],
    sections: [
      {
        labelKey: 'navigation.sections.publicRecordsFinance',
        items: [
          {
            labelKey: 'navigation.items.fullDisclosureReports',
            href: '/transparency/full-disclosure',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.officialDocuments',
            href: '/transparency/documents',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.financialTransparency',
            href: '/transparency/finance',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.nationalBudget2027',
            href: '/transparency/2027-budget',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.publicRecordsStatistics',
            href: '/statistics/public-records',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.legislationStatistics',
            href: '/statistics/legislation',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.dataVerification',
        items: [
          {
            labelKey: 'navigation.items.dataSources',
            href: '/transparency/sources',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.methodology',
            href: '/transparency/methodology',
            kind: 'real',
          },
          {
            // Points at the redirect's own destination (see next.config.ts'
            // LEGACY_ALIASES) rather than the /transparency/verification
            // source — internal links should never route crawlers through
            // a redirect hop.
            labelKey: 'navigation.items.howWeVerify',
            href: '/transparency/methodology#verification',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.dataLimitations',
            href: '/transparency/methodology#limitations',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.statisticsOverview',
            href: '/statistics',
            kind: 'real',
          },
        ],
      },
      {
        labelKey: 'navigation.sections.cityCommunity',
        items: [
          {
            labelKey: 'navigation.items.cityProfile',
            href: '/statistics/city-profile',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.populationDemographics',
            href: '/statistics/population',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.demographicsStatistics',
            href: '/statistics/demographics',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.governmentStatisticsPage',
            href: '/statistics/government',
            kind: 'real',
          },
          {
            labelKey: 'navigation.items.barangayDirectory',
            href: '/barangays',
            kind: 'real',
          },
        ],
      },
    ],
  },
  {
    id: 'about',
    labelKey: 'navigation.topLevel.about',
    href: '/about',
    activePathPrefixes: ['/about'],
  },
  {
    id: 'contact',
    labelKey: 'navigation.topLevel.contact',
    href: '/government/contact',
    activePathPrefixes: ['/government/contact'],
  },
] satisfies NavigationItemInput[];

export const mainNavigation: NavigationItem[] = navigationStructure.map(item =>
  item.sections
    ? {
        ...item,
        sections: item.sections.map(section => ({
          ...section,
          items: section.items.map(addDestinationPresentation),
        })),
      }
    : item
);

export const searchNavigation = {
  href: '/search',
  labelKey: 'navigation.search',
  placeholderKey: 'navigation.searchPlaceholder',
  submitLabelKey: 'navigation.searchSubmit',
} as const;

// A header utility beside Search, not an eighth top-level item.
export const assistantNavigation = {
  href: '/assistant',
  labelKey: 'navigation.assistant',
} as const;

export function getSearchHref(query: string) {
  const normalizedQuery = query.trim();
  return normalizedQuery
    ? `${searchNavigation.href}?q=${encodeURIComponent(normalizedQuery)}`
    : searchNavigation.href;
}

// Picks the most specific (longest) matching prefix across every top-level
// item, rather than the first item whose prefix matches in declaration
// order. Ownership of overlapping route families (e.g. Projects owning
// `/statistics/project-spending` while Transparency owns the broader
// `/statistics` prefix) must not depend on array order.
export function getActiveNavigationId(pathname: string): NavigationId | null {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';

  let bestId: NavigationId | null = null;
  let bestPrefixLength = -1;

  for (const item of mainNavigation) {
    for (const prefix of item.activePathPrefixes) {
      const matches =
        prefix === '/'
          ? normalizedPath === '/'
          : normalizedPath === prefix ||
            normalizedPath.startsWith(`${prefix}/`);
      if (!matches) continue;

      if (prefix.length > bestPrefixLength) {
        bestPrefixLength = prefix.length;
        bestId = item.id;
      }
    }
  }

  return bestId;
}

export const footerNavigation = {
  mainSections: [
    {
      title: 'Explore',
      links: [
        { label: 'Services', href: '/services' },
        { label: 'Projects', href: '/projects' },
        { label: 'Government', href: '/government' },
        { label: 'Transparency', href: '/transparency' },
        { label: 'Statistics', href: '/statistics' },
      ],
    },
    {
      // Plain links to the services residents look for most, in every page's
      // HTML: the mega menu and mobile drawer only render once opened.
      title: 'Popular Services',
      links: [
        { label: 'Civil Registry', href: '/services/civil-registry' },
        { label: 'PWD Services', href: '/services/pwd-services' },
        { label: 'Health Services', href: '/services/health-services' },
        { label: 'Senior Citizens', href: '/services/senior-citizens' },
        { label: 'Business Services', href: '/services/business' },
        { label: 'Property & Taxes', href: '/services/property-taxes' },
        { label: 'Social Welfare', href: '/services/social-welfare' },
      ],
    },
    {
      title: 'Public Information',
      links: [
        { label: 'Ask a Question', href: '/assistant' },
        { label: 'City Offices', href: '/government/offices' },
        // Keeps the project listing one hop from every page now that the
        // mobile drawer's links are no longer server-rendered.
        { label: 'City Projects', href: '/projects/city-projects' },
        { label: 'Contact the City', href: '/government/contact' },
        { label: 'Emergency Hotlines', href: '/government/hotlines' },
        { label: 'Official Government Links', href: '/government/links' },
        { label: 'Barangays', href: '/barangays' },
      ],
    },
  ],
  socialLinks: [
    {
      label: 'Facebook',
      href: 'https://www.facebook.com/BetterSanFernandoOrg',
    },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/company/bettersanfernando',
    },
    { label: 'GitHub', href: 'https://github.com/bettersanfernando' },
  ],
};
