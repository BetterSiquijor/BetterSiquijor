// Opt-in refresh only. Site builds use the checked-in Siquijor GeoJSON extract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  openSync,
  readSync,
  closeSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { Readable } from 'node:stream';
import { createInterface } from 'node:readline';
import { createInflateRaw, inflateRawSync } from 'node:zlib';

/**
 * Extracts the Siquijor Province (adm2_pcode == PH07061) subset from the
 * BetterGov.ph Dataset 31 / HOTOSM Philippines Points of Interest GeoJSON ZIP
 * (`hotosm_phl_points_of_interest_osm_geojson.zip`) and writes the canonical
 * extract to `data/osm/siquijor_points_of_interest.geojson`.
 *
 * Usage:
 *   npm run data:import:poi -- /path/to/hotosm_phl_points_of_interest_osm_geojson.zip
 *   npm run data:import:poi   (downloads directly from the upstream S3 archive)
 */

const BETTERGOV_DATASET_ID = 31;
const BETTERGOV_DATASET_URL = 'https://data.bettergov.ph/datasets/31';
const HDX_DATASET_URL =
  'https://data.humdata.org/dataset/hotosm_phl_points_of_interest';
const SOURCE_ARCHIVE_NAME = 'hotosm_phl_points_of_interest_osm_geojson.zip';
const SOURCE_ARCHIVE_URL =
  'https://production-raw-data-api.s3.amazonaws.com/ISO3/PHL/points_of_interest/hotosm_phl_points_of_interest_osm_geojson.zip';
const OUTPUT_FILE = 'data/osm/siquijor_points_of_interest.geojson';
const SIQUIJOR_ADM2_PCODE = 'PH07061';

function parseZipEntries(zipBuffer) {
  // Locate End of Central Directory (EOCD) signature 0x06054b50 from the end
  const maxComment = Math.min(zipBuffer.length, 65557);
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= zipBuffer.length - maxComment; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  assert(eocdOffset >= 0, 'ZIP End of Central Directory record not found');

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  const entries = new Map();
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    assert.equal(
      zipBuffer.readUInt32LE(pos),
      0x02014b50,
      'Invalid ZIP Central Directory header'
    );
    const method = zipBuffer.readUInt16LE(pos + 10);
    const compressedSize = zipBuffer.readUInt32LE(pos + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(pos + 24);
    const nameLen = zipBuffer.readUInt16LE(pos + 28);
    const extraLen = zipBuffer.readUInt16LE(pos + 30);
    const commentLen = zipBuffer.readUInt16LE(pos + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(pos + 42);
    const name = zipBuffer.toString('utf8', pos + 46, pos + 46 + nameLen);

    // Compute exact compressed payload offset from Local File Header
    assert.equal(
      zipBuffer.readUInt32LE(localHeaderOffset),
      0x04034b50,
      `Invalid Local File Header for ${name}`
    );
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataOffset = localHeaderOffset + 30 + localNameLen + localExtraLen;

    entries.set(name, {
      name,
      method,
      compressedSize,
      uncompressedSize,
      dataOffset,
    });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function readZipEntryBuffer(zipBuffer, entry) {
  const slice = zipBuffer.subarray(
    entry.dataOffset,
    entry.dataOffset + entry.compressedSize
  );
  if (entry.method === 0) return slice;
  if (entry.method === 8) return inflateRawSync(slice);
  throw new Error(`Unsupported ZIP compression method ${entry.method}`);
}

function createZipEntryStream(zipBuffer, entry) {
  const slice = zipBuffer.subarray(
    entry.dataOffset,
    entry.dataOffset + entry.compressedSize
  );
  const raw = Readable.from([slice]);
  if (entry.method === 0) return raw;
  if (entry.method === 8) return raw.pipe(createInflateRaw());
  throw new Error(`Unsupported ZIP compression method ${entry.method}`);
}

function parseReadme(text) {
  const get = label => {
    const match = text.match(new RegExp(`^${label}:\\s*(.+)$`, 'm'));
    return match ? match[1].trim() : null;
  };
  const generatedRaw = get('Generated');
  const exportedAt = generatedRaw
    ? generatedRaw.replace(' UTC', 'Z').replace(' ', 'T')
    : null;
  const featuresRaw = get('Features');
  const nationwideFeatureCount = featuresRaw
    ? Number(featuresRaw.replaceAll(',', ''))
    : null;
  return {
    exportedAt,
    oexVersion: get('oex version'),
    snapshotDate: get('Snapshot'),
    nationwideFeatureCount,
  };
}

function readFullFile(path) {
  const size = statSync(path).size;
  const buf = Buffer.allocUnsafe(size);
  const fd = openSync(path, 'r');
  try {
    let offset = 0;
    while (offset < size) {
      const read = readSync(fd, buf, offset, size - offset, offset);
      if (read <= 0) break;
      offset += read;
    }
    assert.equal(offset, size, `Short read on ${path}`);
  } finally {
    closeSync(fd);
  }
  return buf;
}

async function loadZipBuffer() {
  if (process.argv[2]) {
    console.log(`Reading local archive: ${process.argv[2]}`);
    return readFullFile(process.argv[2]);
  }
  console.log(`Downloading ${SOURCE_ARCHIVE_URL}…`);
  const res = await fetch(SOURCE_ARCHIVE_URL);
  if (!res.ok)
    throw new Error(`HTTP ${res.status} fetching ${SOURCE_ARCHIVE_URL}`);
  return Buffer.from(await res.arrayBuffer());
}

const zipBuffer = await loadZipBuffer();
const archiveSha256 = createHash('sha256').update(zipBuffer).digest('hex');
const entries = parseZipEntries(zipBuffer);

const readmeEntry = entries.get('README.txt');
const geojsonEntry = entries.get('points_of_interest.geojson');
assert(readmeEntry, 'Archive is missing README.txt');
assert(geojsonEntry, 'Archive is missing points_of_interest.geojson');

const readmeInfo = parseReadme(
  readZipEntryBuffer(zipBuffer, readmeEntry).toString('utf8')
);

const features = [];
let totalFeatures = 0;
const stream = createZipEntryStream(zipBuffer, geojsonEntry);
const rl = createInterface({ input: stream, crlfDelay: Infinity });

for await (const rawLine of rl) {
  const line = rawLine.trim();
  if (
    !line.startsWith('{ "type": "Feature"') &&
    !line.startsWith('{"type":"Feature"')
  ) {
    continue;
  }
  totalFeatures += 1;
  if (!line.includes(SIQUIJOR_ADM2_PCODE)) continue;
  const cleaned = line.endsWith(',') ? line.slice(0, -1) : line;
  const feature = JSON.parse(cleaned);
  if (feature.properties?.adm2_pcode === SIQUIJOR_ADM2_PCODE) {
    features.push(feature);
  }
}

assert(
  features.length > 0,
  `No features found for adm2_pcode == ${SIQUIJOR_ADM2_PCODE}`
);
if (readmeInfo.nationwideFeatureCount) {
  assert.equal(
    totalFeatures,
    readmeInfo.nationwideFeatureCount,
    'Parsed nationwide feature count matches README.txt'
  );
}

const namedFeatureCount = features.filter(f =>
  Boolean(f.properties?.name)
).length;
const unnamedFeatureCount = features.length - namedFeatureCount;
const multiTaggedFeatureCount = features.filter(f => {
  const p = f.properties || {};
  return [p.amenity, p.shop, p.tourism, p.man_made].filter(Boolean).length > 1;
}).length;

const metadata = {
  datasetId: 'hotosm_phl_points_of_interest-osm',
  bettergovDatasetId: BETTERGOV_DATASET_ID,
  bettergovDatasetUrl: BETTERGOV_DATASET_URL,
  title: 'Siquijor Points of Interest (OpenStreetMap / HOTOSM extract)',
  source:
    'OpenStreetMap contributors via HOTOSM / HDX oex (BetterGov.ph Dataset 31)',
  sourceUrl: 'https://www.openstreetmap.org/',
  hdxUrl: HDX_DATASET_URL,
  snapshotDate: readmeInfo.snapshotDate,
  exportedAt: readmeInfo.exportedAt,
  oexVersion: readmeInfo.oexVersion,
  license: 'Open Database License (ODC-ODbL 1.0)',
  licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  sourceArchive: SOURCE_ARCHIVE_NAME,
  sourceArchiveUrl: SOURCE_ARCHIVE_URL,
  sourceArchiveSha256: archiveSha256,
  nationwideFeatureCount: totalFeatures,
  filter: 'adm2_pcode == PH07061 (adm2_name == Siquijor)',
  featureCount: features.length,
  namedFeatureCount,
  unnamedFeatureCount,
  multiTaggedFeatureCount,
  caveat:
    'OpenStreetMap data is crowd-sourced and reflects where volunteer mappers have been active; urban and tourist areas are usually better represented than remote barangays. Business hours, availability, and OCHA ADM3/ADM4 boundary assignments should be cross-checked locally.',
};

// Write compact single-line-per-feature GeoJSON matching siquijor_waterways.geojson
mkdirSync('data/osm', { recursive: true });
const lines = [
  '{',
  '"type": "FeatureCollection",',
  '"name": "siquijor_points_of_interest",',
  `"metadata": ${JSON.stringify(metadata, null, 2)},`,
  '"features": [',
  ...features.map(
    (feature, idx) =>
      JSON.stringify(feature) + (idx < features.length - 1 ? ',' : '')
  ),
  ']',
  '}',
];
writeFileSync(OUTPUT_FILE, lines.join('\n') + '\n');

console.log(
  `Extracted ${features.length} Siquijor POIs (${namedFeatureCount} named, ${unnamedFeatureCount} unnamed, ${multiTaggedFeatureCount} dual-tagged) from ${totalFeatures.toLocaleString('en-US')} PH features -> ${OUTPUT_FILE}`
);
