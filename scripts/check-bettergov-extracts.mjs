import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const census = readJson('data/records/census.json');
const censusPsgcSet = new Set(
  census.municipalities.flatMap(m => m.barangays.map(b => b.psgc))
);

// 1. Dataset 23 — Administrative Boundaries
const provGeo = readJson('data/geo/siquijor_boundaries_province.geojson');
const muniGeo = readJson('data/geo/siquijor_boundaries_municipalities.geojson');
const brgyGeo = readJson('data/geo/siquijor_boundaries_barangays.geojson');
assert.equal(provGeo.features.length, 1, 'Province boundary has 1 feature');
assert.equal(
  muniGeo.features.length,
  6,
  'Municipal boundaries have 6 features'
);
assert.equal(
  brgyGeo.features.length,
  134,
  'Barangay boundaries have 134 features'
);
for (const f of brgyGeo.features) {
  assert(
    censusPsgcSet.has(f.properties.psgc),
    `Barangay boundary PSGC matches census: ${f.properties.psgc}`
  );
}
assert.equal(
  sha256('public/data/siquijor-barangays.geojson'),
  sha256('data/geo/siquijor_boundaries_barangays.geojson'),
  'Public barangay boundaries match canonical'
);

// 2. Dataset 42 — Offline OSM PMTiles
const osmManifest = readJson('data/geo/siquijor_osm_vector_manifest.json');
assert.equal(
  sha256('data/geo/siquijor_osm_vector.pmtiles'),
  osmManifest.extractedArchive.sha256,
  'OSM vector PMTiles matches manifest SHA-256'
);
assert.equal(
  sha256('public/data/siquijor-osm-vector.pmtiles'),
  osmManifest.extractedArchive.sha256,
  'Public OSM vector PMTiles matches canonical'
);

// 3. Datasets 26, 30, 32, 33, 34, 35 — HOTOSM Complements & Critical Facilities
const osmLayers = readJson('data/derived/osm-layers.json');
assert(osmLayers.culturalPlaces.featureCount >= 90);
assert(osmLayers.seaPorts.featureCount >= 5);
assert(osmLayers.airports.featureCount >= 1);
assert(osmLayers.financialServices.featureCount >= 15);
assert(osmLayers.healthFacilities.featureCount >= 80);
assert(osmLayers.criticalFacilities.recordCount >= 50);

// 4. Dataset 40 x 22 — Building Exposure
const bldg = readJson('data/hazards/siquijor_building_exposure.json');
assert.equal(
  bldg.byMunicipality.reduce((s, m) => s + m.totalBuildings, 0),
  bldg.province.totalBuildings,
  'Building exposure municipality totals reconcile with province'
);
assert.equal(
  bldg.byBarangay.reduce((s, b) => s + b.totalBuildings, 0),
  bldg.province.totalBuildings,
  'Building exposure barangay totals reconcile with province'
);
assert(
  bldg.province.anyHazard > 0,
  'Building exposure finds mapped NOAH zones'
);

// 5. Dataset 45 — COA Audits
const coa = readJson('data/records/coa-audits.json');
assert.equal(
  coa.lgus.length,
  7,
  'COA audits cover Province + 6 municipalities'
);
assert(coa.lguFinancialProfiles.length >= 160);
assert(coa.barangayFinancialProfiles.length >= 90);
assert(coa.auditOpinions.length >= 45);
assert(coa.auditFindings.length >= 140);
assert.deepEqual(readJson('public/data/coa-audits.json'), coa);

// 6. Datasets 19 & 2 — DPWH & Flood Control
const dpwh = readJson('data/records/dpwh-projects.json');
assert(dpwh.projects.length >= 750);
assert.equal(
  dpwh.projects.filter(p => p.inFloodControlDashboard).length,
  4,
  'All 4 Dataset 2 Siquijor flood control contracts cross-referenced'
);
assert.equal(
  new Set(dpwh.projects.map(p => p.contractId)).size,
  dpwh.projects.length,
  'DPWH contract IDs are deduplicated'
);
for (const p of dpwh.projects) {
  if (p.lat !== null && p.lon !== null) {
    assert(
      p.lat >= 9.05 && p.lat <= 9.35 && p.lon >= 123.4 && p.lon <= 123.75,
      `DPWH coordinate within Siquijor bounds: ${p.contractId}`
    );
  }
}

// 7. Datasets 17 & 8 — BIR Zonal Values & Collections
const zonal = readJson('data/records/zonal-values.json');
assert(zonal.entries.length >= 4500);
assert(zonal.byMunicipality.length === 6);
const birCol = readJson('data/records/bir-collections.json');
assert(birCol.annualSeries.length >= 20);
assert(birCol.monthly2025.length === 9);
assert(
  /Negros Oriental and Siquijor/i.test(birCol.metadata.reportedAreaLabel),
  'BIR collections clearly preserve combined Negros Oriental and Siquijor scope'
);

// 8. Dataset 5 — Open PhilGEPS
const procSum = readJson('data/records/procurement-summary.json');
const procAwards = readJson('data/records/procurement-awards.json');
assert.equal(procAwards.awards.length, procSum.metadata.uniqueAwardCount);
assert(procSum.metadata.uniqueNoticeCount >= 20000);
assert(procSum.metadata.uniqueAwardCount >= 10000);

// 9. Datasets 25, 3 & 4 — Elections & Open Congress
const elections = readJson('data/records/elections.json');
assert(elections.winners.length >= 600);
assert(elections.localVotes.length >= 1200);
const congress = readJson('data/records/congress-bills.json');
assert(congress.bills.length >= 90);
assert(
  congress.bills.every(b => b.title && b.sourceUrl.startsWith('https://'))
);

// Check expected public CSV/GeoJSON files exist
for (const file of [
  'public/data/siquijor-province-boundary.geojson',
  'public/data/siquijor-municipalities.geojson',
  'public/data/siquijor-barangays.geojson',
  'public/data/siquijor-osm-vector.pmtiles',
  'public/data/cultural-places-osm.csv',
  'public/data/financial-services-osm.csv',
  'public/data/health-facilities-osm.csv',
  'public/data/sea-ports-osm.csv',
  'public/data/airports-osm.csv',
  'public/data/critical-facilities.csv',
  'public/data/noah-building-exposure.csv',
  'public/data/coa-lgu-financials.csv',
  'public/data/coa-audit-opinions.csv',
  'public/data/coa-audit-findings.csv',
  'public/data/dpwh-projects.csv',
  'public/data/dpwh-projects.geojson',
  'public/data/zonal-values.csv',
  'public/data/bir-collections.csv',
  'public/data/procurement-awards.csv',
  'public/data/election-winners.csv',
  'public/data/election-votes.csv',
  'public/data/congress-bills.csv',
]) {
  assert(existsSync(file), `Generated BetterGov download exists: ${file}`);
}

console.log(
  `BetterGov extracts checks passed: 134 barangay polygons, ${osmManifest.extractedArchive.tileCount} OSM vector tiles, ${bldg.province.totalBuildings} buildings screened (${bldg.province.anyHazard} exposed), ${coa.auditFindings.length} COA findings, ${dpwh.projects.length} DPWH projects, ${zonal.entries.length} BIR zonal values, ${procSum.metadata.uniqueAwardCount} PhilGEPS awards, ${elections.winners.length} election winners, ${congress.bills.length} Congress bills.`
);
