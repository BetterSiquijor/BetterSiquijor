import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildProsielcoHistorySummary,
  prosielcoHistoryCsv,
} from './lib/prosielco-history.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const validDate = d =>
  /^\d{4}-\d\d-\d\d$/.test(d) && new Date(d).toISOString().slice(0, 10) === d;

const census = read('data/records/census.json');
const towns = new Set(census.municipalities.map(m => m.name));
const barangays = new Set(
  census.municipalities.flatMap(m => m.barangays.map(b => b.name))
);
const validCategories = new Set([
  'scheduled',
  'supply',
  'unscheduled',
  'emergency',
  'billing',
  'office',
  'milestone',
]);

const canonical = read('data/records/prosielco-history.json');
const publicCopy = read('public/data/prosielco-history.json');
assert.deepEqual(
  publicCopy,
  canonical,
  'public/data/prosielco-history.json matches canonical record'
);

const derivedSummary = read('data/derived/prosielco-history-summary.json');
const publicSummary = read('public/data/prosielco-history-summary.json');
const expectedSummary = buildProsielcoHistorySummary(canonical, census);
assert.deepEqual(
  derivedSummary,
  expectedSummary,
  'data/derived/prosielco-history-summary.json matches computed summary'
);
assert.deepEqual(
  publicSummary,
  derivedSummary,
  'public/data/prosielco-history-summary.json matches derived summary'
);

const csvBody = readFileSync('public/data/prosielco-history.csv', 'utf8');
assert.equal(
  csvBody,
  prosielcoHistoryCsv(canonical),
  'public/data/prosielco-history.csv matches canonical records'
);

const { metadata, records } = canonical;
assert.equal(
  metadata.includedRecords,
  records.length,
  'metadata.includedRecords matches records.length'
);
assert.equal(
  metadata.includedRecords +
    metadata.excludedEmptyOrLinks +
    metadata.excludedNonOperational +
    metadata.deduplicatedSameDayReposts,
  metadata.scrapedTotalPosts,
  'All scraped Facebook posts are reconciled'
);
assert.equal(
  new Set(records.map(r => r.id)).size,
  records.length,
  'PROSIELCO history post IDs are unique'
);

for (const r of records) {
  assert(validDate(r.date), `Valid date: ${r.id}`);
  assert.equal(r.month, r.date.slice(0, 7), `Valid month: ${r.id}`);
  assert(
    r.publishedAt.endsWith('+08:00') &&
      Number.isFinite(Date.parse(r.publishedAt)),
    `Valid +08:00 timestamp: ${r.id}`
  );
  assert(validCategories.has(r.category), `Valid category: ${r.id}`);
  assert(
    r.url.startsWith('https://www.facebook.com/prosielco.official/') ||
      r.url.startsWith('https://www.facebook.com/reel/'),
    `Official PROSIELCO Facebook permalink: ${r.id}`
  );
  assert(r.title && r.excerpt, `Title and excerpt present: ${r.id}`);
  assert(
    r.towns.every(t => towns.has(t)),
    `Valid PSA municipality names: ${r.id}`
  );
  assert(
    r.barangays.every(b => barangays.has(b)),
    `Valid PSA barangay names: ${r.id}`
  );
}

console.log(
  `PROSIELCO power history checked: ${records.length} operational records (${metadata.dateRange.start} to ${metadata.dateRange.end}) across ${derivedSummary.byMonth.length} months.`
);
