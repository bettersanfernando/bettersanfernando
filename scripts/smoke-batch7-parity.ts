#!/usr/bin/env -S node --experimental-strip-types
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { getBarangays } from '../src/data/civic/demographics.ts';
import { getDemographicProfileRecords } from '../src/data/civic/demographicProfile.ts';
import {
  getFinanceObservations,
  getFinanceReports,
} from '../src/data/civic/finance.ts';
import { getCityOffices } from '../src/data/civic/government.ts';
import { getBarangayContactsMetadata } from '../src/data/civic/governmentBarangayContacts.ts';
import {
  getExecutiveOrders,
  getOrdinances,
  getResolutions,
} from '../src/data/civic/legislation.ts';
import {
  getCoveredProjectIds,
  getProjectCostUtilizationObservations,
} from '../src/data/civic/projectCostUtilization.ts';
import {
  getAllProjectEvidence,
  getProjects,
} from '../src/data/civic/projects.ts';
import { getSearchDocuments } from '../src/data/civic/search.ts';
import {
  getServiceCategory,
  getServiceHref,
  getServices,
} from '../src/data/civic/services.ts';
import { plannedPages } from '../src/data/plannedPages.ts';

const manifest = JSON.parse(
  readFileSync('src/data/generated/civic/manifest.json', 'utf8')
) as { datasets: Record<string, { record_count: number }> };

assert.equal(Object.keys(manifest.datasets).length, 24);
assert.equal(getProjects().length, 425);
assert.equal(getAllProjectEvidence().length, 824);
assert.equal(getProjectCostUtilizationObservations().length, 298);
assert.equal(getCoveredProjectIds().length, 106);
assert.equal(getServices().length, 188);
assert.equal(new Set(getServices().map(getServiceCategory)).size, 17);
assert.equal(getCityOffices().length, 44);
assert.equal(getBarangays().length, 35);
assert.equal(getBarangayContactsMetadata().recordCount, 324);
assert.equal(getExecutiveOrders().length, 13);
assert.equal(getOrdinances().length, 11);
assert.equal(getResolutions().length, 2);
assert.equal(getFinanceReports().length, 55);
assert.equal(getFinanceObservations().length, 124);
assert.equal(getDemographicProfileRecords().length, 136);
assert.equal(getSearchDocuments().length, 2250);
assert.equal(plannedPages.length, 0);

const staticPaths = (
  readdirSync('src/app/[locale]', { recursive: true }) as string[]
)
  .filter(
    file =>
      file.endsWith('page.tsx') &&
      !file.includes('[') &&
      !file.endsWith('not-found.tsx')
  )
  .map(file => {
    const route = file.replace(/\\/g, '/').replace(/\/?page\.tsx$/, '');
    return route ? `/${route}` : '/';
  });
const dynamicPaths = [
  ...new Set(
    getServices().map(service => `/services/${getServiceCategory(service)}`)
  ),
  ...getServices().map(getServiceHref),
  ...getProjects().map(project => `/projects/${project.id}`),
  ...getCityOffices().map(office => `/government/offices/${office.office_id}`),
];
const canonicalPaths = [...staticPaths, ...dynamicPaths];
// 42 = 39 (pre-Batch-9) + /sitemap + /accessibility (both added in Batch 9)
// + /transparency/2027-budget. /assistant makes 43.
// This filesystem scan counts every literal page.tsx, including /search —
// unlike sitemap.ts's STATIC_ROUTES, which deliberately excludes /search
// (noindex; see src/app/[locale]/search/page.tsx) — so it stays at 43 even though
// the sitemap itself lists one fewer static route.
assert.equal(staticPaths.length, 43);
assert.equal(dynamicPaths.length, 674);
assert.equal(canonicalPaths.length, 717);
assert.equal(new Set(canonicalPaths).size, 717);

const queryRoutes = [
  '/search',
  '/projects/city-projects',
  '/projects/sources',
  '/barangays',
  '/procurement/bid-results',
  '/procurement/contracts',
  '/legislation/executive-orders',
  '/legislation/ordinances',
  '/government/barangay-contacts',
  '/government/offices',
  '/government/links',
];
for (const route of queryRoutes) {
  const source = readFileSync(`src/app/[locale]${route}/page.tsx`, 'utf8');
  assert.match(source, /export const dynamic = ['"]force-dynamic['"]/);
  if (route !== '/government/links') {
    assert.match(source, /query string|search parameters/i);
  }
}

const breadcrumbsSource = readFileSync(
  'src/components/ui/Breadcrumbs.tsx',
  'utf8'
);
assert.match(breadcrumbsSource, /<BreadcrumbListJsonLd/);

const navbarSource = readFileSync('src/components/layout/Navbar.tsx', 'utf8');
for (const behavior of [
  /setIsMobileOpen\(open => !open\)/,
  /document\.addEventListener\('pointerdown'/,
  /event\.key !== 'Escape'/,
  /aria-expanded=/,
  /localizeHref\(href, 'fil'\)/,
]) {
  assert.match(navbarSource, behavior);
}
const utilityBarSource = readFileSync(
  'src/components/layout/CivicUtilityBar.tsx',
  'utf8'
);
assert.match(utilityBarSource, /<a[\s\S]*?href=\{languageHrefs\[language\]\}/);
assert.match(utilityBarSource, /data-locale-link/);
// Phones have no other language control, so the switch must not be hidden there.
assert.match(
  utilityBarSource,
  /className="flex [^"]*"\s+aria-label=\{t\('navigation\.language'\)\}/
);
assert.match(
  readFileSync('src/components/i18n/LocaleNavigation.tsx', 'utf8'),
  /anchor\.hasAttribute\('data-locale-link'\)/
);
const serviceCategorySource = readFileSync(
  'src/app/[locale]/services/service-category-view.tsx',
  'utf8'
);
assert.match(serviceCategorySource, /categoryServices\.filter/);
assert.match(serviceCategorySource, /aria-live="polite"/);

console.log(
  'Batch 7 parity smoke passed: protected data and 717 routes, 11 justified force-dynamic pages, breadcrumb JSON-LD, navbar/mobile/keyboard/language behavior, and service filtering.'
);
