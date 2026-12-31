import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { buildTyphoonTracks } from './lib/typhoon-tracks.mjs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const { derived } = buildTyphoonTracks();
const written = readJson('data/derived/typhoon-tracks.json');
const publicSummary = readJson('public/data/typhoon-tracks-summary.json');

assert.deepEqual(
  written,
  derived,
  'Derived typhoon tracks JSON matches canonical data/typhoons/ extracts'
);
assert.deepEqual(
  publicSummary,
  derived,
  'Public typhoon tracks summary JSON matches derived build'
);

assert.equal(
  sha256('public/data/typhoon-tracks-visayas.geojson'),
  derived.metadata.hashes.geojson,
  'Public typhoon GeoJSON matches canonical extract'
);
assert.equal(
  sha256('public/data/typhoon-tracks-summary.csv'),
  derived.metadata.hashes.csv,
  'Public typhoon summary CSV matches canonical extract'
);
assert.equal(
  sha256('public/data/typhoon-tracks-siquijor-100km.json'),
  derived.metadata.hashes.within100Km,
  'Public Siquijor <=100km JSON matches canonical extract'
);
assert.equal(
  sha256('public/data/typhoon-tracks-points.json'),
  derived.metadata.hashes.points,
  'Public compact track points JSON matches canonical extract'
);
assert.equal(
  sha256('public/data/typhoon-tracks-philippines.json'),
  derived.metadata.hashes.philippines,
  'Public Philippines 2,478-storm full-track JSON matches canonical extract'
);

assert.deepEqual(
  derived.metadata.coverageYears,
  [1884, 2026],
  'Coverage spans 1884–2026'
);
assert.equal(
  derived.stats.totalVisayasCorridor,
  519,
  'All 519 Visayas & Siquijor corridor storms preserved'
);
assert.equal(
  derived.storms.length,
  519,
  'Compact storm index contains all 519 storms'
);
assert.equal(
  derived.stats.directCrossings,
  10,
  'All 10 direct Siquijor Island crossings accounted for'
);
assert.equal(
  derived.stats.within25km,
  29,
  'All 29 storms within 25 km of Siquijor accounted for'
);
assert.equal(
  derived.stats.within50km,
  48,
  'All 48 storms within 50 km of Siquijor accounted for'
);
assert.equal(
  derived.stats.within100km,
  77,
  'All 77 storms within 100 km of Siquijor accounted for'
);
assert.equal(
  derived.stats.within150km,
  107,
  'All 107 storms within 150 km of Siquijor accounted for'
);
assert.equal(
  derived.metadata.pointCount,
  33236,
  'All 33,236 best-track fixes preserved'
);

const sidSet = new Set(derived.storms.map(s => s.sid));
assert.equal(sidSet.size, derived.storms.length, 'Storm SIDs are unique');

assert.equal(
  derived.curated.directCrossingSids.length,
  10,
  'Curated direct crossings list has 10 storms'
);
for (const sid of derived.curated.directCrossingSids) {
  const s = derived.storms.find(item => item.sid === sid);
  assert(
    s && s.crossedSiquijor && s.minDistKm === 0,
    `Direct crossing SID valid: ${sid}`
  );
}

assert.equal(
  derived.curated.landmarks.length,
  14,
  'Curated landmarks list has 14 benchmark cyclones'
);
for (const lm of derived.curated.landmarks) {
  assert(sidSet.has(lm.sid), `Landmark SID resolves: ${lm.sid}`);
  assert(
    lm.shortLabel && lm.noteEn && lm.noteCeb,
    `Landmark bilingual metadata present: ${lm.sid}`
  );
}

// Reconcile monthly and decadal totals with 519 corridor / 77 within-100km totals
assert.equal(
  derived.stats.byMonth.reduce((sum, m) => sum + m.visayas, 0),
  519,
  'Monthly Visayas corridor counts reconcile to 519'
);
assert.equal(
  derived.stats.byMonth.reduce((sum, m) => sum + m.within100km, 0),
  77,
  'Monthly Siquijor <=100km counts reconcile to 77'
);
assert.equal(
  derived.stats.byDecade.reduce((sum, d) => sum + d.visayas, 0),
  519,
  'Decadal Visayas corridor counts reconcile to 519'
);
assert.equal(
  derived.stats.byDecade.reduce((sum, d) => sum + d.within100km, 0),
  77,
  'Decadal Siquijor <=100km counts reconcile to 77'
);

// Verify points file has every SID and exact point count
const pointsDoc = readJson('public/data/typhoon-tracks-points.json');
let countedPoints = 0;
for (const s of derived.storms) {
  const pts = pointsDoc.pointsBySid[s.sid];
  assert(
    Array.isArray(pts) && pts.length === s.pointCount,
    `Track points match for ${s.sid}`
  );
  countedPoints += pts.length;
}
assert.equal(
  countedPoints,
  33236,
  'Sum of per-storm track points equals 33,236'
);

// Verify CSV, GeoJSON, and within-100km JSON counts
const csvLines = readFileSync('public/data/typhoon-tracks-summary.csv', 'utf8')
  .trim()
  .split(/\r?\n/);
assert.equal(csvLines.length - 1, 519, 'CSV contains all 519 storm rows');

const geojson = readJson('public/data/typhoon-tracks-visayas.geojson');
assert.equal(geojson.features.length, 519, 'GeoJSON contains all 519 features');

const within100 = readJson('public/data/typhoon-tracks-siquijor-100km.json');
assert.equal(
  within100.storms.length,
  77,
  'Within-100km JSON contains all 77 Siquijor storms'
);

const philippines = readJson('public/data/typhoon-tracks-philippines.json');
assert.equal(
  philippines.storms.length,
  2478,
  'Philippines full-track JSON contains all 2,478 storms'
);
let phPoints = 0;
let phVisayasOverlap = 0;
for (const row of philippines.storms) {
  if (row[17] === 1) phVisayasOverlap += 1;
  phPoints += Array.isArray(row[18]) ? row[18].length : 0;
}
assert.equal(
  phVisayasOverlap,
  519,
  'Philippines archive includes all 519 Visayas corridor storms'
);
assert.equal(
  phPoints,
  147173,
  'Philippines archive preserves all 147,173 best-track fixes'
);

// Verify cartographic WebP posters exist
assert.equal(
  derived.curated.atlasPosters.length,
  3,
  'All 3 cartographic typhoon atlas posters listed'
);
for (const poster of derived.curated.atlasPosters) {
  assert(
    existsSync('public' + poster.src),
    `Cartographic poster exists: public${poster.src}`
  );
  assert(poster.sizeBytes > 10000, `Poster file non-empty: ${poster.src}`);
}

// Verify source citations exist in service-sources.json
const serviceSources = readJson('data/sources/service-sources.json').sources;
assert(
  serviceSources.some(
    s =>
      s.id === 'noaa-ibtracs-v04r01-wp' &&
      s.url.startsWith('https://www.ncei.noaa.gov/')
  ),
  'NOAA IBTrACS v04r01 source entry exists in service-sources.json'
);
assert(
  serviceSources.some(
    s =>
      s.id === 'gadm-v41-phl-boundaries' &&
      s.url.startsWith('https://gadm.org/')
  ),
  'GADM v4.1 boundaries source entry exists in service-sources.json'
);

console.log(
  `Historical typhoon track checks passed: ${derived.stats.totalVisayasCorridor} Visayas corridor storms (${derived.stats.within100km} within 100 km, ${derived.stats.directCrossings} direct Siquijor crossings, ${derived.metadata.pointCount.toLocaleString('en-US')} track points, 1884–2026).`
);
