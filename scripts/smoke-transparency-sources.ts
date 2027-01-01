#!/usr/bin/env -S node --experimental-strip-types
import assert from 'node:assert/strict';
import { readNextRoute } from './smoke-next-route.ts';
import { getTransparencySourceInventory } from '../src/data/civic/transparencySources.ts';

const inventory = getTransparencySourceInventory();

assert.equal(inventory.release.exportVersion, 'v0.1.0');
assert.equal(inventory.release.sourceDataVersion, 'v0.1.1');
assert.equal(inventory.release.datasetCount, 24);
assert.equal(inventory.publishedDomains.length, 13);
assert.deepEqual(
  inventory.publishedDomains.map(domain => domain.id),
  [
    'projects',
    'project-evidence',
    'project-cost-utilization',
    'population',
    'geography',
    'city-offices',
    'executive-orders',
    'ordinances',
    'resolutions',
    'finance',
    'full-disclosure',
    'official-documents',
    'national-budget-fy2027',
  ]
);

const expectedRecordCounts = {
  projects: 303,
  'project-evidence': 617,
  'project-cost-utilization': 298,
  population: 35,
  geography: 36,
  'city-offices': 44,
  'executive-orders': 13,
  ordinances: 11,
  resolutions: 2,
  finance: 55,
  'full-disclosure': 12,
  'official-documents': 12,
  'national-budget-fy2027': 6,
};
for (const domain of inventory.publishedDomains) {
  assert.equal(domain.recordCount, expectedRecordCounts[domain.id]);
  assert.ok(domain.datasetPaths.length > 0);
  for (const datasetPath of domain.datasetPaths) {
    assert.ok(
      inventory.release.datasetNames.includes(datasetPath),
      `${datasetPath} must be declared by the public manifest`
    );
  }
}

const geography = inventory.publishedDomains.find(
  domain => domain.id === 'geography'
);
assert.ok(geography);
assert.match(geography.authority, /Community-maintained/);
assert.doesNotMatch(geography.authority, /^Philippine Statistics Authority$/);
assert.equal(geography.links.length, 2);

assert.deepEqual(
  inventory.unavailableDomains.map(domain => [domain.id, domain.status]),
  [['person-directories', 'NOT_EXPORTED']]
);

const pageSource = readNextRoute('/transparency/sources');
for (const privateField of [
  'sha256',
  'source_commit',
  'generated_from',
  'recovery-queue',
  'source-manifest',
]) {
  assert.ok(
    !pageSource.includes(privateField),
    `${privateField} must not be surfaced by the page`
  );
}

console.log('[smoke-transparency-sources] OK');
console.log(
  `  ${inventory.release.datasetCount} datasets · ${inventory.publishedDomains.length} published domains`
);
