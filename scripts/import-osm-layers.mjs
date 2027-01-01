// Opt-in refresh only. Site builds use the checked-in Siquijor extracts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';

/**
 * Extracts Siquijor Province (adm2_pcode == PH07061) geospatial layers from
 * BetterGov.ph Datasets 30, 32, 33, 34, 35 (HOTOSM ODbL 1.0) and Dataset 26
 * (Philippine Critical Facilities).
 *
 * Usage:
 *   npm run data:import:osm-layers -- /path/to/cache-dir
 *   npm run data:import:osm-layers
 */

const SIQUIJOR_ADM2_PCODE = 'PH07061';

const HOT_LAYERS = [
  {
    key: 'cultural',
    datasetId: 30,
    title: 'Cultural Places of Philippines',
    cacheName: 'ds30_cultural.zip',
    url: 'https://production-raw-data-api.s3.amazonaws.com/ISO3/PHL/cultural_places/hotosm_phl_cultural_places_osm_geojson.zip',
    output: 'data/osm/siquijor_cultural_places.geojson',
  },
  {
    key: 'seaports',
    datasetId: 32,
    title: 'Sea Ports of Philippines',
    cacheName: 'ds32_seaports.zip',
    url: 'https://production-raw-data-api.s3.amazonaws.com/ISO3/PHL/sea_ports/hotosm_phl_sea_ports_osm_geojson.zip',
    output: 'data/osm/siquijor_sea_ports.geojson',
  },
  {
    key: 'airports',
    datasetId: 33,
    title: 'Airports of Philippines',
    cacheName: 'ds33_airports.zip',
    url: 'https://production-raw-data-api.s3.amazonaws.com/ISO3/PHL/airports/hotosm_phl_airports_osm_geojson.zip',
    output: 'data/osm/siquijor_airports.geojson',
  },
  {
    key: 'financial',
    datasetId: 34,
    title: 'Financial Services of Philippines',
    cacheName: 'ds34_financial.zip',
    url: 'https://production-raw-data-api.s3.amazonaws.com/ISO3/PHL/financial_services/hotosm_phl_financial_services_osm_geojson.zip',
    output: 'data/osm/siquijor_financial_services.geojson',
  },
  {
    key: 'health',
    datasetId: 35,
    title: 'Health Facilities of Philippines',
    cacheName: 'ds35_health.zip',
    url: 'https://production-raw-data-api.s3.amazonaws.com/ISO3/PHL/health_facilities/hotosm_phl_health_facilities_osm_geojson.zip',
    output: 'data/osm/siquijor_health_facilities.geojson',
  },
];

const CRITICAL_URL =
  'https://huggingface.co/datasets/bettergovph/critical-facilities/resolve/main/facilities.json';
const CRITICAL_OUTPUT = 'data/records/critical-facilities.json';

function parseZipEntries(zipBuffer) {
  const maxComment = Math.min(zipBuffer.length, 65557);
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= zipBuffer.length - maxComment; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  assert(eocdOffset >= 0, 'ZIP EOCD not found');
  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    assert.equal(zipBuffer.readUInt32LE(pos), 0x02014b50);
    const method = zipBuffer.readUInt16LE(pos + 10);
    const compressedSize = zipBuffer.readUInt32LE(pos + 20);
    const nameLen = zipBuffer.readUInt16LE(pos + 28);
    const extraLen = zipBuffer.readUInt16LE(pos + 30);
    const commentLen = zipBuffer.readUInt16LE(pos + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(pos + 42);
    const name = zipBuffer.toString('utf8', pos + 46, pos + 46 + nameLen);
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataOffset = localHeaderOffset + 30 + localNameLen + localExtraLen;
    entries.set(name, { name, method, compressedSize, dataOffset });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function readZipEntry(zipBuffer, entry) {
  const slice = zipBuffer.subarray(
    entry.dataOffset,
    entry.dataOffset + entry.compressedSize
  );
  if (entry.method === 0) return slice;
  if (entry.method === 8) return inflateRawSync(slice);
  throw new Error(`Unsupported ZIP method ${entry.method}`);
}

function parseReadme(text) {
  const get = label => {
    const m = text.match(new RegExp(`^${label}:\\s*(.+)$`, 'm'));
    return m ? m[1].trim() : null;
  };
  return {
    exportedAt:
      get('Generated')?.replace(' UTC', 'Z').replace(' ', 'T') || null,
    snapshotDate: get('Snapshot'),
    oexVersion: get('oex version'),
  };
}

async function fetchOrRead(cacheName, url) {
  const dirArg = process.argv[2];
  if (dirArg) {
    const p = join(dirArg, cacheName);
    if (existsSync(p)) return readFileSync(p);
  }
  console.log(`Downloading ${url}…`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

function canonicalMunicipality(name) {
  if (!name) return null;
  return String(name)
    .replace(/\s*\(Capital\)\s*$/i, '')
    .trim();
}

function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-18) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInFeature(lon, lat, feat) {
  const [minLon, minLat, maxLon, maxLat] = feat.properties.bbox;
  if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat)
    return false;
  const g = feat.geometry;
  if (g.type === 'Polygon') {
    if (!pointInRing(lon, lat, g.coordinates[0])) return false;
    for (let h = 1; h < g.coordinates.length; h++) {
      if (pointInRing(lon, lat, g.coordinates[h])) return false;
    }
    return true;
  }
  if (g.type === 'MultiPolygon') {
    for (const poly of g.coordinates) {
      if (pointInRing(lon, lat, poly[0])) {
        let inHole = false;
        for (let h = 1; h < poly.length; h++) {
          if (pointInRing(lon, lat, poly[h])) inHole = true;
        }
        if (!inHole) return true;
      }
    }
  }
  return false;
}

mkdirSync('data/osm', { recursive: true });
mkdirSync('data/records', { recursive: true });

for (const layer of HOT_LAYERS) {
  const zipBuf = await fetchOrRead(layer.cacheName, layer.url);
  const sha256 = createHash('sha256').update(zipBuf).digest('hex');
  const entries = parseZipEntries(zipBuf);
  const geoName = [...entries.keys()].find(n => n.endsWith('.geojson'));
  const readmeName = [...entries.keys()].find(n => /readme/i.test(n));
  assert(geoName, `No GeoJSON in ${layer.cacheName}`);
  const readme = readmeName
    ? parseReadme(
        readZipEntry(zipBuf, entries.get(readmeName)).toString('utf8')
      )
    : {};
  const parsed = JSON.parse(
    readZipEntry(zipBuf, entries.get(geoName)).toString('utf8')
  );
  const siquijorFeatures = parsed.features
    .filter(f => f.properties?.adm2_pcode === SIQUIJOR_ADM2_PCODE)
    .sort((a, b) =>
      String(a.properties?.id || '').localeCompare(
        String(b.properties?.id || '')
      )
    );

  const out = {
    type: 'FeatureCollection',
    metadata: {
      bettergovDatasetId: layer.datasetId,
      bettergovDatasetUrl: `https://data.bettergov.ph/datasets/${layer.datasetId}`,
      title: layer.title,
      source: `OpenStreetMap contributors via HOTOSM / HDX (BetterGov.ph Dataset ${layer.datasetId})`,
      sourceUrl: layer.url,
      sourceSha256: sha256,
      sourceBytes: zipBuf.length,
      license: 'ODC-ODbL 1.0',
      adm2Pcode: SIQUIJOR_ADM2_PCODE,
      snapshotDate: readme.snapshotDate || null,
      exportedAt: readme.exportedAt || null,
      extractedAt: '2027-01-01',
      nationwideFeatureCount: parsed.features.length,
      featureCount: siquijorFeatures.length,
    },
    features: siquijorFeatures,
  };
  writeFileSync(layer.output, JSON.stringify(out) + '\n');
  console.log(
    `[Dataset ${layer.datasetId}] ${layer.key}: ${siquijorFeatures.length} features -> ${layer.output}`
  );
}

// Dataset 26 — Philippine Critical Facilities (assign municipality & barangay using Dataset 23 polygons)
const brgyGeo = JSON.parse(
  readFileSync('data/geo/siquijor_boundaries_barangays.geojson', 'utf8')
);
const muniGeo = JSON.parse(
  readFileSync('data/geo/siquijor_boundaries_municipalities.geojson', 'utf8')
);

const cfBuf = await fetchOrRead('ds26_facilities.json', CRITICAL_URL);
const cfSha256 = createHash('sha256').update(cfBuf).digest('hex');
const cfAll = JSON.parse(cfBuf.toString('utf8'));
assert(Array.isArray(cfAll), 'Expected array in Dataset 26 facilities.json');

const siqCf = [];
for (const item of cfAll) {
  const coords = item?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) continue;
  const [lon, lat] = coords;
  if (lon < 123.43 || lon > 123.74 || lat < 9.08 || lat > 9.33) continue;

  let brgyMatch = brgyGeo.features.find(f => pointInFeature(lon, lat, f));
  let muniMatch = brgyMatch
    ? null
    : muniGeo.features.find(f => pointInFeature(lon, lat, f));

  // Fallback to nearest barangay centroid within 1.5 km for coastal points
  if (!brgyMatch && !muniMatch) {
    let best = null;
    let bestDist = Infinity;
    for (const f of brgyGeo.features) {
      const d = Math.hypot(
        lon - f.properties.centroidLon,
        lat - f.properties.centroidLat
      );
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    if (best && bestDist < 0.025) brgyMatch = best;
  }

  siqCf.push({
    type: item.type || null,
    amenity: item.amenity || null,
    name: item.name || null,
    osmId: item.osm_id ?? null,
    lat: Math.round(lat * 1e6) / 1e6,
    lon: Math.round(lon * 1e6) / 1e6,
    municipality: brgyMatch
      ? brgyMatch.properties.municipality
      : muniMatch
        ? canonicalMunicipality(muniMatch.properties.name)
        : null,
    barangay: brgyMatch ? brgyMatch.properties.name : null,
    barangayPsgc: brgyMatch ? brgyMatch.properties.psgc : null,
  });
}

siqCf.sort(
  (a, b) =>
    String(a.type || '').localeCompare(String(b.type || '')) ||
    String(a.municipality || '').localeCompare(String(b.municipality || '')) ||
    String(a.name || '').localeCompare(String(b.name || ''))
);

const typeCounts = {};
for (const f of siqCf) {
  const t = f.type || 'other';
  typeCounts[t] = (typeCounts[t] || 0) + 1;
}

const cfOut = {
  metadata: {
    bettergovDatasetId: 26,
    bettergovDatasetUrl: 'https://data.bettergov.ph/datasets/26',
    title: 'Philippine Critical Facilities — Siquijor Province Extract',
    publisher: 'BetterGov.ph',
    sourceUrl: CRITICAL_URL,
    sourceSha256: cfSha256,
    sourceBytes: cfBuf.length,
    nationwideCount: cfAll.length,
    recordCount: siqCf.length,
    typeCounts,
    extractedAt: '2027-01-01',
    note: 'Community-mapped and open-data critical facilities within Siquijor Province bounds, spatially joined to Dataset 23 barangay boundaries. Verify emergency services against BetterSiquijor’s verified hospital and police station records.',
  },
  facilities: siqCf,
};
writeFileSync(CRITICAL_OUTPUT, JSON.stringify(cfOut, null, 2) + '\n');
console.log(
  `[Dataset 26] critical-facilities: ${siqCf.length} records -> ${CRITICAL_OUTPUT}`
);
