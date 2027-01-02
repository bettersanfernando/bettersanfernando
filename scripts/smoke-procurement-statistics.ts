#!/usr/bin/env -S node --experimental-strip-types
import assert from 'node:assert/strict';
import { readNextRoute } from './smoke-next-route.ts';
import { getProcurementStatistics } from '../src/data/civic/procurementStatistics.ts';

const first = getProcurementStatistics();
const second = getProcurementStatistics();

assert.deepEqual(first, second, 'procurement statistics must be deterministic');
assert.equal(first.projects.total, 326);
assert.equal(first.evidence.total, 646);
assert.deepEqual(first.projects.lifecycle, [
  { key: 'PLANNED', count: 2, denominator: 326, percentage: 0.6 },
  { key: 'PROCUREMENT', count: 24, denominator: 326, percentage: 7.4 },
  { key: 'AWARDED', count: 226, denominator: 326, percentage: 69.3 },
  { key: 'CONTRACTED', count: 33, denominator: 326, percentage: 10.1 },
  {
    key: 'IMPLEMENTATION_REPORTED',
    count: 41,
    denominator: 326,
    percentage: 12.6,
  },
]);
assert.equal(
  first.projects.lifecycle.reduce((sum, item) => sum + item.count, 0),
  first.projects.total
);
assert.deepEqual(
  Object.fromEntries(
    first.projects.fieldCoverage.map(item => [item.key, item.count])
  ),
  {
    approvedBudgetAbc: 286,
    winningBidAmount: 250,
    contractAmount: 37,
    contractNumber: 35,
  }
);
assert.ok(
  first.projects.fieldCoverage.every(
    item => item.denominator === first.projects.total
  )
);
assert.equal(first.bidResults.total, 239);
assert.equal(first.bidResults.projectsRepresented, 239);
assert.deepEqual(
  Object.fromEntries(
    first.bidResults.fieldCoverage.map(item => [item.key, item.count])
  ),
  {
    approvedBudgetAbc: 231,
    winningBidAmount: 238,
    winningBidder: 238,
    attachment: 239,
  }
);
assert.ok(
  first.bidResults.fieldCoverage.every(
    item => item.denominator === first.bidResults.total
  )
);
assert.equal(
  first.bidResults.byDocumentYear.reduce(
    (sum, item) => sum + item.count,
    first.bidResults.unknownDocumentDate
  ),
  first.bidResults.total
);
assert.equal(first.bidResults.unknownDocumentDate, 14);
assert.equal(first.awardsAndContracts.awarded, 226);
assert.equal(first.awardsAndContracts.contracted, 33);
assert.equal(first.awardsAndContracts.withContractAmount, 37);
assert.equal(first.awardsAndContracts.withContractNumber, 35);

const pageSource = readNextRoute('/statistics/procurement');
for (const privateField of [
  'source_sha256',
  'retrieval_status',
  'archive_path',
  'research_queue',
  'collision',
  'audit_notes',
]) {
  assert.ok(
    !pageSource.includes(privateField),
    `${privateField} must not be surfaced by the page`
  );
}
assert.ok(!pageSource.includes('evidence.facts'));
assert.doesNotMatch(pageSource, /savings|money saved|efficiency score/i);
assert.doesNotMatch(
  pageSource,
  /total abc|total winning bid|total contract amount/i
);
assert.match(
  pageSource,
  /Actual expenditure is not currently available in the\s+published\s+procurement dataset\./
);
assert.match(pageSource, /PROCUREMENT STATISTICS/);
assert.match(pageSource, /Published procurement evidence and coverage/);
assert.match(pageSource, /Two distinct denominators are used/);
assert.match(pageSource, /Current documentary status distribution/);
assert.match(pageSource, /What procurement fields are available\?/);
assert.match(pageSource, /Bid-result evidence completeness and timeline/);
assert.match(pageSource, /Award and contract evidence remain distinct/);
assert.match(pageSource, /How to interpret these statistics/);
assert.match(pageSource, /Explore procurement records and evidence/);

console.log('[smoke-procurement-statistics] OK');
console.log(
  `  projects: ${first.projects.total}; evidence: ${first.evidence.total}; bid results: ${first.bidResults.total}; awarded: ${first.awardsAndContracts.awarded}; contracted: ${first.awardsAndContracts.contracted}`
);
