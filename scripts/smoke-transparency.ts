import assert from 'node:assert/strict';
import { mainNavigation } from '../src/data/navigation.ts';
import { plannedPages } from '../src/data/plannedPages.ts';
import { getTransparencySummary } from '../src/data/civic/transparencySummary.ts';
import { getTransparencySourceInventory } from '../src/data/civic/transparencySources.ts';
import { readNextRoute } from './smoke-next-route.ts';

const summary = getTransparencySummary();
const inventory = getTransparencySourceInventory();
const pageSource = readNextRoute('/transparency');

assert.ok(!plannedPages.some(page => page.path === '/transparency'));
assert.equal(mainNavigation.length, 7);

assert.equal(summary.release.datasetFiles, inventory.release.datasetCount);
assert.equal(
  summary.release.publishedDomains,
  inventory.publishedDomains.length
);
assert.equal(summary.projects.total, 425);
assert.equal(summary.projects.evidence, 824);
assert.equal(summary.projects.bidResults, 253);
assert.equal(summary.projects.awarded, 241);
assert.equal(summary.projects.contracted, 106);
assert.equal(summary.government.officeRecords, 44);
assert.equal(summary.legislation.executiveOrders, 13);
assert.equal(summary.legislation.ordinances, 11);
assert.equal(summary.legislation.resolutions, 2);
assert.equal(summary.population.total, 377_534);
assert.equal(summary.population.census, '2024 POPCEN');
assert.equal(summary.population.barangays, 35);
assert.equal(summary.population.urbanBarangays, 34);
assert.equal(summary.population.ruralBarangays, 1);
assert.equal(summary.geography.cityBoundaries, 1);
assert.equal(summary.geography.barangayBoundaries, 35);

assert.ok(
  !summary.unavailable.some(domain => domain.id === 'full-disclosure'),
  'full-disclosure must no longer be listed as unavailable now that it is published'
);
assert.ok(
  !summary.unavailable.some(domain => domain.id === 'finance'),
  'finance must no longer be listed as unavailable now that City Finances is published'
);
assert.ok(
  !summary.unavailable.some(domain => domain.id === 'resolutions'),
  'resolutions must no longer be listed as unavailable now that Resolutions is published'
);

for (const href of ['/transparency/finance', '/legislation/resolutions']) {
  assert.match(pageSource, new RegExp(`["']${href}["']`));
}

assert.doesNotMatch(pageSource, /data does not exist|City has no resolutions/i);
assert.doesNotMatch(
  pageSource,
  /BHERT.*(?:name|phone|email)|raw source path|hash|recovery queue/i
);

console.log('Transparency smoke checks passed.');
