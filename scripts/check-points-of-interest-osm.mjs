import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildPointsOfInterestOsm } from './lib/points-of-interest-osm.mjs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const { derived, namedFeatures, csvRows, localPlaces } =
  buildPointsOfInterestOsm();
const written = readJson('data/derived/points-of-interest-osm.json');

assert.deepEqual(
  written,
  derived,
  'Derived Points of Interest JSON matches canonical Siquijor GeoJSON + local overlay'
);
assert.equal(
  sha256('public/data/points-of-interest-osm.geojson'),
  derived.metadata.sha256,
  'Public Points of Interest GeoJSON matches canonical OSM extract'
);
assert.equal(
  derived.metadata.osmFeatureCount,
  1056,
  'All 1,056 upstream OSM Siquijor POI features preserved'
);
assert.equal(
  derived.metadata.osmNamedFeatureCount,
  823,
  'All 823 named upstream OSM Siquijor POI features preserved'
);
assert.equal(
  derived.metadata.osmUnnamedFeatureCount,
  233,
  'All 233 unnamed upstream OSM Siquijor POI features preserved'
);
assert.equal(
  derived.metadata.featureCount,
  derived.metadata.osmFeatureCount + derived.metadata.localFeatureCount,
  'Combined POI count equals OSM extract plus active local overlay entries'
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
  derived.municipalityCounts.reduce((sum, m) => sum + m.osm, 0),
  derived.metadata.osmFeatureCount,
  'Municipality OSM totals reconcile to upstream OSM total'
);
assert.equal(
  derived.municipalityCounts.reduce((sum, m) => sum + m.local, 0),
  derived.metadata.localFeatureCount,
  'Municipality local overlay totals reconcile to active local overlay total'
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
  derived.metadata.osmFeatureCount,
  'Canonical OSM GeoJSON feature count matches metadata'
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
  'Points of Interest CSV row count matches extracted OSM features'
);

// Validate reusable local POI overlay records.
const localCanonical = readJson('data/records/points-of-interest-local.json');
const localPublic = readJson('public/data/points-of-interest-local.json');
assert.deepEqual(
  localPublic,
  localCanonical,
  'Public local POI overlay matches canonical data/records/points-of-interest-local.json'
);
assert(
  /^\d{4}-\d\d-\d\d$/.test(localCanonical.metadata?.reviewedAt || ''),
  'Local POI overlay has valid reviewedAt date'
);
const census = readJson('data/records/census.json');
const validTowns = new Set(census.municipalities.map(m => m.name));
const seenLocalIds = new Set();
for (const place of localPlaces) {
  assert(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(place.id || ''),
    `Local POI has valid slug id: ${place.id}`
  );
  assert(!seenLocalIds.has(place.id), `Duplicate local POI id: ${place.id}`);
  seenLocalIds.add(place.id);
  assert(
    typeof place.name === 'string' && place.name.trim().length > 0,
    `Local POI has name: ${place.id}`
  );
  assert(
    validTowns.has(place.municipality),
    `Local POI has valid census municipality: ${place.id} (${place.municipality})`
  );
  assert(
    Number.isFinite(place.lat) &&
      Number.isFinite(place.lon) &&
      place.lat >= 9.05 &&
      place.lat <= 9.35 &&
      place.lon >= 123.4 &&
      place.lon <= 123.75,
    `Local POI coordinate inside Siquijor bounds: ${place.id} (${place.lat}, ${place.lon})`
  );
  const tagKeys = ['amenity', 'tourism', 'shop', 'man_made'].filter(
    k => typeof place.tags?.[k] === 'string' && place.tags[k].trim().length > 0
  );
  assert(
    tagKeys.length > 0,
    `Local POI defines at least one valid tag (amenity, tourism, shop, or man_made): ${place.id}`
  );
  assert(
    typeof place.sourceLabel === 'string' &&
      place.sourceLabel.trim().length > 0,
    `Local POI has sourceLabel: ${place.id}`
  );
  assert(
    /^\d{4}-\d\d-\d\d$/.test(place.addedAt || ''),
    `Local POI has valid addedAt date: ${place.id}`
  );
  assert(
    /^\d{4}-\d\d-\d\d$/.test(place.reviewedAt || ''),
    `Local POI has valid reviewedAt date: ${place.id}`
  );
  if (place.googleMapsUrl) {
    assert.equal(
      new URL(place.googleMapsUrl).protocol,
      'https:',
      `Local POI googleMapsUrl uses HTTPS: ${place.id}`
    );
  }
  if (place.website) {
    assert.equal(
      new URL(place.website).protocol,
      'https:',
      `Local POI website uses HTTPS: ${place.id}`
    );
  }
  for (const detail of place.details || []) {
    assert(
      detail.labelEn && detail.labelCeb && detail.value,
      `Local POI detail has bilingual labels and value: ${place.id}`
    );
  }
}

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
  `Points of Interest checks passed: ${derived.metadata.osmFeatureCount} OSM + ${derived.metadata.localFeatureCount} local overlay = ${derived.metadata.featureCount} total features (${derived.metadata.namedFeatureCount} named, ${derived.metadata.distinctSubtypes} subtypes) across 6 municipalities.`
);
