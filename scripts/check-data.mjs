import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { collectRoutes } from './lib/routes.mjs';
import { createHash } from 'node:crypto';
import {
  salaryCsv,
  validateSalaries,
  validateLocalPay,
} from './lib/salaries.mjs';

const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));
const census = readJSON('public/data/census.json');
assert.equal(
  census.municipalities.length,
  6,
  'All six municipalities are present'
);
const barangays = census.municipalities.flatMap(m => m.barangays);
assert.equal(barangays.length, 134, 'All 134 barangays are present');
assert.equal(
  new Set(barangays.map(b => b.psgc)).size,
  134,
  'Barangay codes are unique'
);
for (const m of census.municipalities) {
  assert.equal(m.barangays.length, m.barangayCount, `${m.name}: complete list`);
  assert.equal(
    m.barangays.reduce((sum, b) => sum + b.population, 0),
    m.population,
    `${m.name}: population reconciles`
  );
  assert(
    m.barangays.every(
      b =>
        /^\d{10}$/.test(b.psgc) &&
        Number.isInteger(b.population) &&
        b.population >= 0
    )
  );
}
assert.equal(
  census.municipalities.reduce((sum, m) => sum + m.population, 0),
  107642,
  'Provincial census total'
);
assert.equal(
  readFileSync('public/data/barangays.csv', 'utf8').trim().split(/\r?\n/)
    .length,
  135,
  'CSV includes header and all records'
);

const officials = readJSON('public/data/officials.json');
assert.equal(officials.officials.length, 71, 'Verified elected-office records');
for (const o of officials.officials) {
  assert(
    o.name && o.role && o.sourceId && o.reviewedAt,
    'Every official has provenance'
  );
  assert(officials.sources.some(s => s.id === o.sourceId));
}
const offices = readJSON('public/data/offices.json');
assert.equal(offices.offices.length, offices.coverage.records);
assert.equal(
  new Set(offices.offices.map(o => o.id)).size,
  offices.offices.length
);
for (const o of offices.offices) {
  assert(offices.sources.some(s => s.id === o.sourceId));
  for (const p of o.phones)
    assert(
      p.replace(/\D/g, '').length >= 7,
      'No zero or incomplete phone placeholders'
    );
}

const financial = readJSON('public/data/financial-records.json');
assert.equal(financial.records.length, 8);
const statement = financial.records.find(
  r => r.recordType === 'statement-of-receipts-and-expenditures'
);
assert.equal(statement.metrics.length, 50);
assert.equal(statement.period, '2024');
assert.equal(statement.unit, 'PHP million');
assert.equal(new Set(statement.metrics.map(m => m.key)).size, 50);
for (const m of statement.metrics) {
  assert(Number.isFinite(m.value));
  assert.equal(
    Number(m.sourceValue.replaceAll(',', '')),
    m.value,
    'Source display precision retained'
  );
  assert.equal(m.unit, 'PHP million');
}
const values = Object.fromEntries(statement.metrics.map(m => [m.key, m.value]));
const near = (a, b) =>
  assert(
    Math.abs(a - b) < 0.021,
    'Published figures reconcile within source rounding'
  );
near(
  values.opening_cash_balance +
    values.total_receipts -
    values.total_expenditures,
  values.fund_cash_available
);
near(
  values.fund_cash_available -
    values.prior_year_accounts_payable -
    values.continuing_appropriation,
  values.ending_cash_balance
);
assert.equal(
  financial.records.filter(r => r.recordType === 'procurement-notice').length,
  5
);
for (const r of financial.records) {
  assert(r.sourceUrl && r.reviewed && r.period);
  if (r.localDocument) {
    const p = 'public' + r.localDocument;
    assert(existsSync(p), `Source attachment exists: ${p}`);
    if (p.endsWith('.pdf'))
      assert.equal(readFileSync(p).subarray(0, 5).toString(), '%PDF-');
  }
}

const extract = financial.records.find(
  r => r.id === 'siquijor-provincial-sre-2025-page1'
);
assert.equal(extract.period, '2025');
assert.equal(
  extract.metrics.length,
  24,
  'Only the clearly dated 2025 page is included'
);
assert(
  extract.metrics.every(
    m => m.pdfPage === 1 && m.printedPage === 586 && m.unit === 'PHP million'
  )
);
assert(
  !extract.metrics.some(
    m => m.key === 'total_expenditures' || m.key === 'ending_cash_balance'
  ),
  'Do not combine the contradictory continuation heading into the 2025 extract'
);
for (const r of [statement, extract]) {
  const digest = createHash('sha256')
    .update(readFileSync('public' + r.localDocument))
    .digest('hex');
  assert.equal(
    digest,
    r.validation.sourceSha256,
    'Original financial PDF matches the reviewed attachment'
  );
  for (const m of r.metrics)
    assert.equal(Number(m.sourceValue.replaceAll(',', '')), m.value);
}

// Public downloads must match canonical records, not independently edited copies.
for (const name of [
  'census',
  'officials',
  'offices',
  'financial-records',
  'salaries',
  'local-government-pay',
  'community',
  'update-maps',
  'points-of-interest-local',
]) {
  assert.deepEqual(
    readJSON(`public/data/${name}.json`),
    readJSON(`data/records/${name}.json`),
    `${name}: regenerate public downloads after editing canonical data`
  );
}
const salaries = readJSON('data/records/salaries.json');
validateSalaries(salaries);
validateLocalPay(readJSON('data/records/local-government-pay.json'), census);
assert.equal(
  readFileSync('public/data/salaries.csv', 'utf8'),
  salaryCsv(salaries),
  'Salary CSV matches Part II records'
);
const sourceRegisters = [
  'college-sources',
  'facility-sources',
  'census-sources',
  'officials-sources',
  'financial-sources',
  'salary-sources',
  'service-sources',
  'business-service-sources',
  'citizen-service-sources',
  'community-sources',
  'bettergov-sources',
];
const sourceIds = new Set();
for (const name of sourceRegisters) {
  const canonical = readJSON(`data/sources/${name}.json`);
  assert.deepEqual(
    readJSON(`public/data/${name}.json`),
    canonical,
    `${name}: source export matches canonical register`
  );
  assert.equal(
    new Set(canonical.sources.map(s => s.id)).size,
    canonical.sources.length,
    'Source IDs are unique within each register'
  );
  for (const s of canonical.sources) {
    assert(
      s.id && s.title && s.publisher && s.url,
      'Sources identify the responsible publisher'
    );
    assert.equal(new URL(s.url).protocol, 'https:');
    if (s.localDocument && s.sourceSha256) {
      assert.equal(
        createHash('sha256')
          .update(readFileSync('public' + s.localDocument))
          .digest('hex'),
        s.sourceSha256,
        'Stored source attachment matches the reviewed original'
      );
    }
    sourceIds.add(s.id);
  }
}
for (const group of readJSON('data/guide-exports.json').groups) {
  const exported = readJSON('public/data/' + group.exportFile);
  assert.equal(exported.guides.length, group.guides.length);
  for (const g of group.guides) {
    const match = exported.guides.find(e => e.path === g.path);
    assert(match, `Exported guide exists: ${g.path}`);
    assert.equal(
      match.content || match.contentMarkdown,
      readFileSync(g.path, 'utf8'),
      'Guide download matches the page text'
    );
    for (const id of g.sourceIds || g.sources || [])
      assert(sourceIds.has(id), `Guide source resolves: ${g.path} → ${id}`);
  }
}

const { routes, pages } = collectRoutes();
for (const file of pages) {
  const body = readFileSync(file, 'utf8');
  assert(
    !/lorem ipsum|John Doe|Jane Doe|\{YOUR_[A-Z_]+\}|What we cannot yet confirm/i.test(
      body
    ),
    `No filler or removed sections: ${file}`
  );
  for (const match of body.matchAll(/\]\((\/[^)\s]*)\)/g)) {
    const href = decodeURIComponent(match[1].split(/[?#]/)[0]);
    assert(
      routes.has(href) || existsSync('public' + href),
      `Internal link resolves: ${file} → ${href}`
    );
  }
}

const updatesFeed = readJSON('public/data/updates.json');
const derivedUpdates = readJSON('data/derived/updates.json');
assert.deepEqual(
  derivedUpdates,
  updatesFeed,
  'Derived updates feed agrees with public/data/updates.json'
);
const townNames = new Set(census.municipalities.map(m => m.name));
const updateCategoryIds = new Set(updatesFeed.categories.map(c => c.id));
assert(updatesFeed.updates.length > 0, 'Updates feed has entries');
assert.equal(
  new Set(updatesFeed.updates.map(u => u.id)).size,
  updatesFeed.updates.length,
  'Update IDs are unique'
);
for (const u of updatesFeed.updates) {
  if (u.endsOn !== undefined) {
    assert(
      u.urgency === 'advisory' &&
        /^\d{4}-\d\d-\d\d$/.test(u.endsOn) &&
        new Date(u.endsOn).toISOString().slice(0, 10) === u.endsOn &&
        (!u.effectiveDate || u.endsOn >= u.effectiveDate.slice(0, 10)),
      'Check advisory end date: ' + u.id
    );
  }
  if (u.startsAt || u.endsAt) {
    assert(
      [u.startsAt, u.endsAt].every(t => t?.endsWith('+08:00')) &&
        Date.parse(u.startsAt) < Date.parse(u.endsAt),
      'Check advisory times: ' + u.id
    );
  }
  assert(/^\d{4}-\d\d-\d\d$/.test(u.publishedAt), `Valid update date: ${u.id}`);
  assert(updateCategoryIds.has(u.category), `Valid update category: ${u.id}`);
  assert(
    ['advisory', 'update', 'new-guide'].includes(u.urgency),
    `Valid update urgency: ${u.id}`
  );
  assert(
    u.towns.every(t => townNames.has(t)),
    `Valid update towns: ${u.id}`
  );
  assert(
    u.title && u.cebTitle && u.summary && u.cebSummary && u.ctaEn && u.ctaCeb,
    `Bilingual update fields present: ${u.id}`
  );
  assert(
    u.sourceName && u.sourceUrl.startsWith('https://'),
    `Verified HTTPS source on update: ${u.id}`
  );
  for (const dest of [u.to, u.secondaryTo].filter(Boolean)) {
    const cleanPath = decodeURIComponent(dest.split(/[?#]/)[0]);
    assert(
      routes.has(cleanPath),
      `Update internal link resolves: ${u.id} → ${cleanPath}`
    );
  }
}

const updateMaps = readJSON('public/data/update-maps.json');
const updateIdSet = new Set(updatesFeed.updates.map(u => u.id));
const inSiquijor = (lat, lon, label) => {
  assert(
    Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      lat >= 9.05 &&
      lat <= 9.35 &&
      lon >= 123.4 &&
      lon <= 123.75,
    `Coordinate inside Siquijor bounds: ${label} (${lat}, ${lon})`
  );
};
assert(
  updateIdSet.has(updateMaps.dumanhogDetour.updateId),
  'Dumanhog detour map links to an active update ID'
);
inSiquijor(
  updateMaps.dumanhogDetour.closedBridge.lat,
  updateMaps.dumanhogDetour.closedBridge.lon,
  'dumanhog-bridge'
);
for (const [lat, lon] of updateMaps.dumanhogDetour.closedBridge.closedSegment) {
  inSiquijor(lat, lon, 'dumanhog-bridge closedSegment');
}
assert(
  updateMaps.dumanhogDetour.routes.length >= 3,
  'Dumanhog detour map defines all three DPWH route groups'
);
for (const r of updateMaps.dumanhogDetour.routes) {
  assert(
    r.id && r.color && r.enName && r.cebName && r.segments.length > 0,
    `Valid detour route metadata: ${r.id}`
  );
  for (const seg of r.segments) {
    assert(seg.length >= 2, `Detour route segment has >= 2 vertices: ${r.id}`);
    for (const [lat, lon] of seg) inSiquijor(lat, lon, `detour route ${r.id}`);
  }
}
for (const lm of updateMaps.dumanhogDetour.landmarks) {
  assert(
    lm.id && lm.name && lm.enInstruction && lm.cebInstruction,
    `Bilingual detour landmark: ${lm.id}`
  );
  inSiquijor(lm.lat, lm.lon, `detour landmark ${lm.id}`);
}
for (const ref of updateMaps.dumanhogDetour.referencePoints) {
  inSiquijor(ref.lat, ref.lon, `detour ref ${ref.id}`);
}
for (const loc of updateMaps.updateLocations) {
  assert(
    updateIdSet.has(loc.updateId),
    `Mapped update resolves in updates feed: ${loc.updateId}`
  );
  assert(
    townNames.has(loc.municipality),
    `Mapped update has valid municipality: ${loc.updateId}`
  );
  assert(
    loc.name && loc.cebName && loc.enPinSummary && loc.cebPinSummary,
    `Bilingual update location copy: ${loc.updateId}`
  );
  inSiquijor(loc.lat, loc.lon, `update location ${loc.updateId}`);
  for (const ref of loc.nearbyReferences || []) {
    inSiquijor(ref.lat, ref.lon, `update ref ${loc.updateId}/${ref.id}`);
  }
}

const dataCatalog = readJSON('public/data/data-catalog.json');
assert.deepEqual(
  readJSON('data/derived/data-catalog.json'),
  dataCatalog,
  'Derived data catalog agrees with public/data/data-catalog.json'
);
const catalogCategoryIds = new Set(dataCatalog.categories.map(c => c.id));
assert(dataCatalog.datasets.length > 0, 'Data catalog lists datasets');
assert.equal(
  new Set(dataCatalog.datasets.map(d => d.id)).size,
  dataCatalog.datasets.length,
  'Data catalog dataset IDs are unique'
);
const listedPublicDataFiles = new Set();
for (const ds of dataCatalog.datasets) {
  assert(
    catalogCategoryIds.has(ds.category),
    `Valid data catalog category: ${ds.id}`
  );
  assert(
    ds.titleEn &&
      ds.titleCeb &&
      ds.summaryEn &&
      ds.summaryCeb &&
      ds.metricsEn &&
      ds.metricsCeb &&
      ds.periodEn &&
      ds.periodCeb,
    `Bilingual data catalog fields present: ${ds.id}`
  );
  assert(
    /^\d{4}-\d\d-\d\d$/.test(ds.reviewedAt),
    `Valid reviewedAt date on catalog dataset: ${ds.id}`
  );
  for (const link of [ds.viewer, ...(ds.relatedLinks || [])]) {
    const cleanPath = decodeURIComponent(link.path.split(/[?#]/)[0]);
    assert(
      routes.has(cleanPath),
      `Data catalog internal route resolves: ${ds.id} → ${cleanPath}`
    );
  }
  assert(ds.downloads.length > 0, `Catalog dataset has downloads: ${ds.id}`);
  for (const dl of ds.downloads) {
    assert(
      existsSync('public' + dl.href),
      `Data catalog download exists: ${ds.id} → ${dl.href}`
    );
    if (dl.href.startsWith('/data/')) listedPublicDataFiles.add(dl.href);
  }
}
function walkPublicData(dir, prefix = '/data') {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = `${dir}/${entry.name}`;
    const href = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) files.push(...walkPublicData(full, href));
    else files.push(href);
  }
  return files;
}
for (const href of walkPublicData('public/data')) {
  assert(
    listedPublicDataFiles.has(href),
    `Every public/data file is listed in /data catalog: ${href}`
  );
}

console.log(
  `Data integrity passed: ${barangays.length} barangays, ${officials.officials.length} officials, ${offices.offices.length} offices, ${salaries.records.length} salary records, 74 financial fields across two distinct periods, 5 notices, ${updatesFeed.updates.length} updates, ${updateMaps.updateLocations.length} mapped update locations, ${dataCatalog.datasets.length} cataloged datasets (${listedPublicDataFiles.size} downloadable files), ${pages.length} indexed pages.`
);
console.log(
  'Checks validate local consistency and provenance fields; factual changes still require primary-source review.'
);

// Article tables must stay consistent with canonical factual records.
for (const m of census.municipalities) {
  const page = readFileSync(
    `content/government/municipalities/${m.slug}.md`,
    'utf8'
  );
  for (const b of m.barangays) {
    assert(
      page.includes(
        `| ${b.name} | ${b.psgc} | ${b.classification} | ${b.population.toLocaleString('en-US')} |`
      ),
      `Barangay article agrees with canonical data: ${m.name}/${b.name}`
    );
  }
}
const officialPage = readFileSync(
  'content/government/departments/provincial-officials.md',
  'utf8'
);
for (const o of officials.officials)
  assert(
    officialPage.includes(o.name),
    `Official appears consistently in the directory: ${o.name}`
  );
const financialPage = readFileSync(
  'content/government/transparency/full-disclosure.md',
  'utf8'
);
for (const m of statement.metrics)
  assert(
    financialPage.includes(`| ${m.label} | ${m.sourceValue} |`),
    `Financial article agrees with canonical data: ${m.key}`
  );

await import('./check-schools.mjs');

await import('./check-facilities.mjs');
await import('./check-colleges.mjs');
await import('./check-hotlines.mjs');
await import('./check-education-osm.mjs');
await import('./check-waterways-osm.mjs');
await import('./check-points-of-interest-osm.mjs');
await import('./check-noah-hazards.mjs');
await import('./check-typhoon-tracks.mjs');
await import('./check-community.mjs');
await import('./check-prosielco-history.mjs');
await import('./check-bettergov-extracts.mjs');
