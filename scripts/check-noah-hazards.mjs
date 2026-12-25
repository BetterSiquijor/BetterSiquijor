import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildNoahHazards } from './lib/noah-hazards.mjs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const { derived, csvRows, manifestSha256 } = buildNoahHazards();
const writtenDerived = readJson('data/derived/noah-hazards.json');
const publicSummary = readJson('public/data/noah-hazards-summary.json');

assert.deepEqual(
  writtenDerived,
  derived,
  'Derived Project NOAH JSON matches canonical Siquijor PMTiles extract'
);
assert.deepEqual(
  publicSummary,
  derived,
  'Public Project NOAH summary JSON matches derived hazard data'
);
assert.equal(
  derived.metadata.pmtilesSha256,
  manifestSha256,
  'Canonical Siquijor PMTiles SHA-256 matches extraction manifest'
);
assert.equal(
  sha256('public/data/siquijor-noah-hazards.pmtiles'),
  derived.metadata.pmtilesSha256,
  'Public Siquijor PMTiles download matches canonical extract'
);
assert.equal(
  derived.metadata.vectorLayerCount,
  9,
  'All 9 Project NOAH vector layers preserved in PMTiles metadata'
);
assert.equal(
  derived.layers.length,
  9,
  'Area statistics computed for all 9 Project NOAH layers'
);

const landslide = derived.layers.find(l => l.layerId === 'landslide');
const ssa1 = derived.layers.find(l => l.layerId === 'storm_surge_ssa1');
const ssa4 = derived.layers.find(l => l.layerId === 'storm_surge_ssa4');
const flood100 = derived.layers.find(l => l.layerId === 'flood_100yr');

assert(
  landslide && landslide.totalKm2 > 100 && landslide.totalKm2 < 200,
  'Siquijor landslide area is within physical island bounds'
);
assert(
  ssa1 && ssa4 && ssa1.totalKm2 > 2 && ssa4.totalKm2 > ssa1.totalKm2,
  'Storm surge area increases monotonically from SSA 1 to SSA 4'
);
assert.equal(
  flood100?.totalKm2,
  0,
  'Project NOAH flood return-period coverage gap for Siquijor accurately reported as 0'
);
assert.equal(
  derived.municipalityViewports.length,
  6,
  'All six Siquijor municipalities have hazard map viewports'
);

for (const site of derived.screenedSites) {
  assert(
    site.lat >= 9.08 &&
      site.lat <= 9.32 &&
      site.lon >= 123.44 &&
      site.lon <= 123.75,
    `Screened site inside Siquijor bounds: ${site.id}`
  );
  for (const val of Object.values(site.hazards)) {
    assert(
      [0, 1, 2, 3].includes(val),
      `Valid NOAH hazard level on ${site.id}: ${val}`
    );
  }
}

const actualCsvRows =
  readFileSync('public/data/noah-facility-exposure.csv', 'utf8')
    .trim()
    .split(/\r?\n/).length - 1;
assert.equal(
  actualCsvRows,
  csvRows.length,
  'Facility & school hazard exposure CSV row count matches screened sites'
);

console.log(
  `Project NOAH hazard checks passed: ${derived.metadata.addressedTiles} MVT tiles, ${landslide.totalKm2} km² landslide, ${ssa4.totalKm2} km² SSA 4 storm surge, ${derived.screeningSummary.totalScreenedSites} sites screened.`
);
