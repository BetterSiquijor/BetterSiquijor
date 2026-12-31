import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildPointsOfInterestOsm } from './lib/points-of-interest-osm.mjs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const { derived, namedFeatures, csvRows } = buildPointsOfInterestOsm();
const written = readJson('data/derived/points-of-interest-osm.json');

assert.deepEqual(
  written,
  derived,
  'Derived Points of Interest JSON matches canonical Siquijor GeoJSON'
);
assert.equal(
  sha256('public/data/points-of-interest-osm.geojson'),
  derived.metadata.sha256,
  'Public Points of Interest GeoJSON matches canonical extract'
);
assert.equal(
  derived.metadata.featureCount,
  1056,
  'All 1,056 Siquijor POI features preserved'
);
assert.equal(
  derived.metadata.namedFeatureCount,
  823,
  'All 823 named Siquijor POI features preserved'
);
assert.equal(
  derived.metadata.unnamedFeatureCount,
  233,
  'All 233 unnamed Siquijor POI features preserved'
);
assert.equal(
  namedFeatures.length,
  derived.metadata.namedFeatureCount,
  'Named POI count matches metadata'
);
assert.equal(
  derived.municipalityCounts.length,
  6,
  'All six municipalities represented in Points of Interest extract'
);
assert.equal(
  derived.municipalityCounts.reduce((sum, m) => sum + m.total, 0),
  derived.metadata.featureCount,
  'Municipality POI totals reconcile to provincial total'
);
assert.equal(
  Object.values(derived.primaryCategoryCounts).reduce((sum, n) => sum + n, 0),
  derived.metadata.featureCount,
  'Primary category counts reconcile to provincial total'
);

for (const row of csvRows) {
  assert(
    Number.isFinite(row.latitude) &&
      Number.isFinite(row.longitude) &&
      row.latitude >= 9.05 &&
      row.latitude <= 9.35 &&
      row.longitude >= 123.4 &&
      row.longitude <= 123.75,
    `POI coordinate inside Siquijor bounds: ${row.osm_id} (${row.latitude}, ${row.longitude})`
  );
  assert(
    row.amenity || row.tourism || row.shop || row.man_made,
    `POI has at least one OSM tag: ${row.osm_id}`
  );
}

const canonical = readJson('data/osm/siquijor_points_of_interest.geojson');
assert.equal(
  canonical.features.length,
  derived.metadata.featureCount,
  'Canonical GeoJSON feature count matches metadata'
);
for (const feature of canonical.features) {
  assert.equal(
    feature.properties?.adm2_pcode,
    'PH07061',
    `Feature filtered to Siquijor PH07061: ${feature.properties?.id}`
  );
}

const actualCsvRows =
  readFileSync('public/data/points-of-interest-osm.csv', 'utf8')
    .trim()
    .split(/\r?\n/).length - 1;
assert.equal(
  actualCsvRows,
  csvRows.length,
  'Points of Interest CSV row count matches extracted features'
);

const serviceSources = readJson('data/sources/service-sources.json').sources;
assert(
  serviceSources.some(
    s =>
      s.id === 'bettergov-31-hotosm-poi' &&
      s.url === 'https://data.bettergov.ph/datasets/31'
  ),
  'BetterGov.ph Dataset 31 source entry exists in service-sources.json'
);

console.log(
  `Points of Interest OSM checks passed: ${derived.metadata.featureCount} features (${derived.metadata.namedFeatureCount} named, ${derived.metadata.distinctSubtypes} subtypes) across 6 municipalities.`
);
