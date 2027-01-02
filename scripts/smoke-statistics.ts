import assert from 'node:assert/strict';
import { mainNavigation } from '../src/data/navigation.ts';
import { plannedPages } from '../src/data/plannedPages.ts';
import { getStatisticsSummary } from '../src/data/civic/statisticsSummary.ts';
import { assertNextRedirect, readNextRoute } from './smoke-next-route.ts';

const summary = getStatisticsSummary();
const pageSource = readNextRoute('/statistics');

await assertNextRedirect('/government/reports-and-statistics', '/statistics');
assert.ok(!plannedPages.some(page => page.path === '/statistics'));
assert.equal(mainNavigation.length, 7);

assert.deepEqual(summary.population, {
  total: 377_534,
  referenceYear: 2024,
  census: '2024 POPCEN',
  barangays: 35,
  urbanBarangays: 34,
  ruralBarangays: 1,
});
assert.equal(summary.projects.total, 425);
assert.deepEqual(summary.projects.lifecycle, {
  PLANNED: 1,
  PROCUREMENT: 36,
  AWARDED: 241,
  CONTRACTED: 106,
  IMPLEMENTATION_REPORTED: 41,
});
assert.equal(summary.projects.attributedToBarangay, 395);
assert.equal(summary.projects.unattributed, 30);
assert.equal(summary.procurement.evidence, 824);
assert.equal(summary.procurement.bidResults, 253);
assert.equal(summary.procurement.bidResultProjects, 253);
assert.equal(summary.government.officeRecords, 44);
assert.equal(summary.geography.cityBoundaries, 1);
assert.equal(summary.geography.barangayBoundaries, 35);

for (const href of [
  '/statistics/population',
  '/statistics/projects',
  '/statistics/procurement',
  '/statistics/city-profile',
  '/statistics/legislation',
  '/statistics/public-records',
]) {
  assert.match(pageSource, new RegExp(`href: ["']${href}["']`));
}

for (const plannedHref of ['/statistics/demographics']) {
  assert.doesNotMatch(
    pageSource,
    new RegExp(`(?:to|href)=["']${plannedHref}["']`)
  );
}

assert.doesNotMatch(
  pageSource,
  /total spending|actual expenditure[^<'"\n]*(?:PHP|\u20b1|[0-9])|savings|transparency score|(?<!not a )city score|completeness score|data-health score/i
);
assert.doesNotMatch(
  pageSource,
  /BHERT|raw finance|private file|recovery queue|hash|internal audit/i
);

console.log('Statistics hub smoke checks passed.');
