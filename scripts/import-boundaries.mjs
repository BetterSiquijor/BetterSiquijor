// Opt-in refresh only. Site builds use the checked-in Siquijor boundary extracts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Extracts Siquijor Province (ADM2_PCODE == PH07061) province, municipality (6),
 * and barangay (134) administrative boundary GeoJSON files from BetterGov.ph
 * Dataset 23 (Philippine Barangay Boundaries — Hierarchical GeoJSON, MIT).
 *
 * Maps 2023 Region VII PSGC codes (07061...) to canonical 2024 NIR PSGC codes
 * (18061...) in `data/records/census.json` while preserving upstream codes.
 *
 * Usage:
 *   npm run data:import:boundaries -- /path/to/cache-dir
 *   npm run data:import:boundaries
 */

const RELEASE_BASE =
  'https://github.com/bendlikeabamboo/barangay-boundaries-repository/releases/download/v2026.4.13.0';
const DATASET_ID = 23;
const DATASET_URL = 'https://data.bettergov.ph/datasets/23';
const SIQUIJOR_ADM2_PCODE = 'PH07061';

const FILES = {
  province: {
    localName: 'ds23_provinces.geojson',
    remoteName: 'provinces.geojson',
    output: 'data/geo/siquijor_boundaries_province.geojson',
  },
  municipalities: {
    localName: 'ds23_municipalities.geojson',
    remoteName: 'municipalities.geojson',
    output: 'data/geo/siquijor_boundaries_municipalities.geojson',
  },
  barangays: {
    localName: 'ds23_barangays.geojson',
    remoteName: 'barangays.geojson',
    output: 'data/geo/siquijor_boundaries_barangays.geojson',
  },
};

function roundCoord(n) {
  return Math.round(n * 1e5) / 1e5;
}

function roundGeometry(geom) {
  const walk = coords =>
    typeof coords[0] === 'number'
      ? [roundCoord(coords[0]), roundCoord(coords[1])]
      : coords.map(walk);
  return {
    type: geom.type,
    coordinates: walk(geom.coordinates),
  };
}

function computeBboxAndCentroid(geom) {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  let areaSum = 0;
  let cxSum = 0;
  let cySum = 0;

  const visitRing = ring => {
    for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    let a = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [x0, y0] = ring[i];
      const [x1, y1] = ring[i + 1];
      const cross = x0 * y1 - x1 * y0;
      a += cross;
      cx += (x0 + x1) * cross;
      cy += (y0 + y1) * cross;
    }
    const ringArea = Math.abs(a) / 2;
    if (ringArea > 0 && a !== 0) {
      areaSum += ringArea;
      cxSum += (cx / (3 * a)) * ringArea;
      cySum += (cy / (3 * a)) * ringArea;
    }
  };

  if (geom.type === 'Polygon') {
    visitRing(geom.coordinates[0]);
  } else if (geom.type === 'MultiPolygon') {
    for (const poly of geom.coordinates) visitRing(poly[0]);
  }

  const centroidLon =
    areaSum > 0
      ? roundCoord(cxSum / areaSum)
      : roundCoord((minLon + maxLon) / 2);
  const centroidLat =
    areaSum > 0
      ? roundCoord(cySum / areaSum)
      : roundCoord((minLat + maxLat) / 2);

  return {
    bbox: [
      roundCoord(minLon),
      roundCoord(minLat),
      roundCoord(maxLon),
      roundCoord(maxLat),
    ],
    centroidLon,
    centroidLat,
  };
}

async function loadRawFile(key) {
  const spec = FILES[key];
  const dirArg = process.argv[2];
  let buf;
  if (dirArg) {
    const p1 = join(dirArg, spec.localName);
    const p2 = join(dirArg, spec.remoteName);
    const chosen = existsSync(p1) ? p1 : p2;
    buf = readFileSync(chosen);
  } else {
    const url = `${RELEASE_BASE}/${spec.remoteName}`;
    console.log(`Downloading ${url}…`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
    buf = Buffer.from(await res.arrayBuffer());
  }
  const sha256 = createHash('sha256').update(buf).digest('hex');
  return {
    json: JSON.parse(buf.toString('utf8')),
    bytes: buf.length,
    sha256,
    url: `${RELEASE_BASE}/${spec.remoteName}`,
  };
}

function toNirPsgc(code) {
  const s = String(code || '').trim();
  if (/^07061\d{5}$/.test(s)) return '18' + s.slice(2);
  return s;
}

const census = JSON.parse(readFileSync('data/records/census.json', 'utf8'));
const muniByPsgc = new Map(census.municipalities.map(m => [m.psgc, m]));
const brgyByPsgc = new Map();
for (const m of census.municipalities) {
  for (const b of m.barangays) {
    brgyByPsgc.set(b.psgc, {
      ...b,
      municipality: m.name,
      municipalitySlug: m.slug,
      municipalityPsgc: m.psgc,
    });
  }
}

mkdirSync('data/geo', { recursive: true });

// 1. Province
const provSrc = await loadRawFile('province');
const provFeatures = provSrc.json.features.filter(
  f => f.properties?.ADM2_PCODE === SIQUIJOR_ADM2_PCODE
);
assert.equal(
  provFeatures.length,
  1,
  'Expected exactly 1 Siquijor province polygon'
);
const provGeom = roundGeometry(provFeatures[0].geometry);
const provBox = computeBboxAndCentroid(provGeom);
const provOut = {
  type: 'FeatureCollection',
  metadata: {
    bettergovDatasetId: DATASET_ID,
    bettergovDatasetUrl: DATASET_URL,
    release: 'v2026.4.13.0',
    license: 'MIT',
    sourceUrl: provSrc.url,
    sourceSha256: provSrc.sha256,
    sourceBytes: provSrc.bytes,
    adm2Pcode: SIQUIJOR_ADM2_PCODE,
    extractedAt: '2027-01-01',
    featureCount: 1,
  },
  features: [
    {
      type: 'Feature',
      properties: {
        psgc: census.province.psgc,
        upstreamPsgc2023: String(provFeatures[0].properties.psgc_code),
        adm2Pcode: SIQUIJOR_ADM2_PCODE,
        name: census.province.name,
        regionCurrent: census.province.region,
        regionUpstream2023: provFeatures[0].properties.ADM1_EN,
        areaSqKm: Number(provFeatures[0].properties.AREA_SQKM.toFixed(3)),
        population2024: census.province.population,
        densityPerSqKm: Number(
          (
            census.province.population / provFeatures[0].properties.AREA_SQKM
          ).toFixed(1)
        ),
        validOn: provFeatures[0].properties.validOn,
        ...provBox,
      },
      geometry: provGeom,
    },
  ],
};
writeFileSync(FILES.province.output, JSON.stringify(provOut) + '\n');

// 2. Municipalities
const muniSrc = await loadRawFile('municipalities');
const muniRaw = muniSrc.json.features.filter(
  f => f.properties?.ADM2_PCODE === SIQUIJOR_ADM2_PCODE
);
assert.equal(
  muniRaw.length,
  6,
  'Expected exactly 6 Siquijor municipality polygons'
);
const muniFeatures = muniRaw
  .map(f => {
    const nirPsgc = toNirPsgc(f.properties.psgc_code);
    const rec = muniByPsgc.get(nirPsgc);
    assert(rec, `Municipality PSGC ${nirPsgc} must exist in census.json`);
    const geom = roundGeometry(f.geometry);
    const box = computeBboxAndCentroid(geom);
    const areaSqKm = Number(f.properties.AREA_SQKM.toFixed(3));
    return {
      type: 'Feature',
      properties: {
        psgc: rec.psgc,
        upstreamPsgc2023: String(f.properties.psgc_code),
        adm3Pcode: f.properties.ADM3_PCODE,
        name: rec.name,
        slug: rec.slug,
        barangayCount: rec.barangayCount,
        population2024: rec.population,
        areaSqKm,
        densityPerSqKm: Number(
          (rec.population / f.properties.AREA_SQKM).toFixed(1)
        ),
        validOn: f.properties.validOn,
        ...box,
      },
      geometry: geom,
    };
  })
  .sort((a, b) => a.properties.psgc.localeCompare(b.properties.psgc));

const muniOut = {
  type: 'FeatureCollection',
  metadata: {
    bettergovDatasetId: DATASET_ID,
    bettergovDatasetUrl: DATASET_URL,
    release: 'v2026.4.13.0',
    license: 'MIT',
    sourceUrl: muniSrc.url,
    sourceSha256: muniSrc.sha256,
    sourceBytes: muniSrc.bytes,
    adm2Pcode: SIQUIJOR_ADM2_PCODE,
    extractedAt: '2027-01-01',
    featureCount: muniFeatures.length,
  },
  features: muniFeatures,
};
writeFileSync(FILES.municipalities.output, JSON.stringify(muniOut) + '\n');

// 3. Barangays
const brgySrc = await loadRawFile('barangays');
const brgyRaw = brgySrc.json.features.filter(
  f => f.properties?.ADM2_PCODE === SIQUIJOR_ADM2_PCODE
);
assert.equal(
  brgyRaw.length,
  134,
  'Expected exactly 134 Siquijor barangay polygons'
);
const seenBrgy = new Set();
const brgyFeatures = brgyRaw
  .map(f => {
    const nirPsgc = toNirPsgc(f.properties.psgc_code);
    const rec = brgyByPsgc.get(nirPsgc);
    assert(rec, `Barangay PSGC ${nirPsgc} must exist in census.json`);
    assert(!seenBrgy.has(nirPsgc), `Duplicate barangay PSGC ${nirPsgc}`);
    seenBrgy.add(nirPsgc);
    const geom = roundGeometry(f.geometry);
    const box = computeBboxAndCentroid(geom);
    const areaSqKm = Number(f.properties.AREA_SQKM.toFixed(4));
    return {
      type: 'Feature',
      properties: {
        psgc: rec.psgc,
        upstreamPsgc2023: String(f.properties.psgc_code),
        adm4Pcode: f.properties.ADM4_PCODE,
        adm3Pcode: f.properties.ADM3_PCODE,
        name: rec.name,
        upstreamName: f.properties.ADM4_EN,
        municipality: rec.municipality,
        municipalitySlug: rec.municipalitySlug,
        municipalityPsgc: rec.municipalityPsgc,
        classification: rec.classification,
        population2024: rec.population,
        areaSqKm,
        densityPerSqKm:
          f.properties.AREA_SQKM > 0
            ? Number((rec.population / f.properties.AREA_SQKM).toFixed(1))
            : null,
        validOn: f.properties.validOn,
        ...box,
      },
      geometry: geom,
    };
  })
  .sort((a, b) => a.properties.psgc.localeCompare(b.properties.psgc));

assert.equal(seenBrgy.size, 134, 'All 134 census barangays matched 1:1');

const brgyOut = {
  type: 'FeatureCollection',
  metadata: {
    bettergovDatasetId: DATASET_ID,
    bettergovDatasetUrl: DATASET_URL,
    release: 'v2026.4.13.0',
    license: 'MIT',
    sourceUrl: brgySrc.url,
    sourceSha256: brgySrc.sha256,
    sourceBytes: brgySrc.bytes,
    adm2Pcode: SIQUIJOR_ADM2_PCODE,
    extractedAt: '2027-01-01',
    featureCount: brgyFeatures.length,
  },
  features: brgyFeatures,
};
writeFileSync(FILES.barangays.output, JSON.stringify(brgyOut) + '\n');

console.log(
  `Imported Siquijor boundaries: 1 province, ${muniFeatures.length} municipalities, ${brgyFeatures.length} barangays (100% PSGC matched).`
);
