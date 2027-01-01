// Opt-in refresh only. Site builds use the checked-in Siquijor OSM PMTiles extract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { zxyToTileId } from './import-noah-hazards.mjs';

/**
 * Extracts a self-contained Siquijor Province PMTiles v3 archive from
 * BetterGov.ph Dataset 42 (Philippines OpenStreetMap Vector Tiles, `ph_osm.pmtiles`)
 * across zooms 0..14 using HTTP Range requests (or a local copy), so BetterSiquijor
 * maps can render an offline-ready vector basemap without downloading 901 MB.
 *
 * Usage:
 *   npm run data:import:osm-pmtiles -- /path/to/ph_osm.pmtiles
 *   npm run data:import:osm-pmtiles   (uses HTTP Range requests against HuggingFace)
 */

const SOURCE_URL =
  'https://huggingface.co/datasets/bettergovph/ph-osm-pmtiles/resolve/main/ph_osm.pmtiles';
const DATASET_URL = 'https://data.bettergov.ph/datasets/42';
const OUTPUT_PMTILES = 'data/geo/siquijor_osm_vector.pmtiles';
const OUTPUT_MANIFEST = 'data/geo/siquijor_osm_vector_manifest.json';

const SIQUIJOR_BBOX = {
  minLon: 123.44,
  minLat: 9.08,
  maxLon: 123.75,
  maxLat: 9.32,
};

function readVarint(buf, pos) {
  let result = 0n;
  let shift = 0n;
  let p = pos;
  while (p < buf.length) {
    const b = buf[p++];
    result |= BigInt(b & 0x7f) << shift;
    if ((b & 0x80) === 0) return { value: Number(result), pos: p };
    shift += 7n;
  }
  throw new Error('Truncated varint');
}

function writeVarint(num, out) {
  let v = BigInt(num);
  while (v >= 0x80n) {
    out.push(Number((v & 0x7fn) | 0x80n));
    v >>= 7n;
  }
  out.push(Number(v));
}

function deserializeDirectory(compressedBuf) {
  const buf = gunzipSync(compressedBuf);
  let pos = 0;
  const nRes = readVarint(buf, pos);
  const n = nRes.value;
  pos = nRes.pos;

  const tileIds = new Array(n);
  let lastId = 0;
  for (let i = 0; i < n; i++) {
    const r = readVarint(buf, pos);
    pos = r.pos;
    lastId += r.value;
    tileIds[i] = lastId;
  }
  const runLengths = new Array(n);
  for (let i = 0; i < n; i++) {
    const r = readVarint(buf, pos);
    pos = r.pos;
    runLengths[i] = r.value;
  }
  const lengths = new Array(n);
  for (let i = 0; i < n; i++) {
    const r = readVarint(buf, pos);
    pos = r.pos;
    lengths[i] = r.value;
  }
  const offsets = new Array(n);
  for (let i = 0; i < n; i++) {
    const r = readVarint(buf, pos);
    pos = r.pos;
    offsets[i] =
      r.value === 0 && i > 0 ? offsets[i - 1] + lengths[i - 1] : r.value - 1;
  }
  return tileIds.map((tileId, i) => ({
    tileId,
    offset: offsets[i],
    length: lengths[i],
    runLength: runLengths[i],
  }));
}

function serializeDirectory(entries) {
  const out = [];
  writeVarint(entries.length, out);
  let lastId = 0;
  for (const e of entries) {
    writeVarint(e.tileId - lastId, out);
    lastId = e.tileId;
  }
  for (const e of entries) writeVarint(e.runLength, out);
  for (const e of entries) writeVarint(e.length, out);
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (i > 0 && e.offset === entries[i - 1].offset + entries[i - 1].length) {
      writeVarint(0, out);
    } else {
      writeVarint(e.offset + 1, out);
    }
  }
  return gzipSync(Buffer.from(out), { level: 9 });
}

function lonLatToTileXY(z, lon, lat) {
  const n = 1 << z;
  const x = Math.max(0, Math.min(n - 1, Math.floor(((lon + 180) / 360) * n)));
  const latRad = (lat * Math.PI) / 180;
  const y = Math.max(
    0,
    Math.min(
      n - 1,
      Math.floor(((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n)
    )
  );
  return [x, y];
}

function findEntryInDir(entries, tileId) {
  let lo = 0;
  let hi = entries.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const e = entries[mid];
    if (tileId < e.tileId) {
      hi = mid - 1;
    } else if (e.runLength > 0 && tileId < e.tileId + e.runLength) {
      return e;
    } else if (
      e.runLength === 0 &&
      (mid + 1 >= entries.length || tileId < entries[mid + 1].tileId)
    ) {
      return e;
    } else {
      lo = mid + 1;
    }
  }
  return null;
}

const localPath = process.argv[2];
let fd = null;
if (localPath && existsSync(localPath)) {
  fd = openSync(localPath, 'r');
}

function readRange(offset, length) {
  if (fd !== null) {
    const buf = Buffer.allocUnsafe(length);
    const n = readSync(fd, buf, 0, length, offset);
    assert.equal(n, length);
    return buf;
  }
  // Use curl -4sSL for reliable IPv4 HTTP Range fetches against HuggingFace CDN
  return execFileSync(
    'curl',
    [
      '-4',
      '-sSLf',
      '-H',
      `Range: bytes=${offset}-${offset + length - 1}`,
      SOURCE_URL,
    ],
    { maxBuffer: 64 * 1024 * 1024 }
  );
}

try {
  const hdr = readRange(0, 127);
  assert.equal(hdr.subarray(0, 7).toString('ascii'), 'PMTiles');
  assert.equal(hdr[7], 3);

  const rootDirOffset = Number(hdr.readBigUInt64LE(8));
  const rootDirLen = Number(hdr.readBigUInt64LE(16));
  const metaOffset = Number(hdr.readBigUInt64LE(24));
  const metaLen = Number(hdr.readBigUInt64LE(32));
  const leafDirsOffset = Number(hdr.readBigUInt64LE(40));
  const tileDataOffset = Number(hdr.readBigUInt64LE(56));
  const intComp = hdr[97];
  const tileComp = hdr[98];
  const tileType = hdr[99];

  const rootEntries = deserializeDirectory(
    readRange(rootDirOffset, rootDirLen)
  );
  const metaRaw = readRange(metaOffset, metaLen);
  const metaObj = JSON.parse(
    (intComp === 2 ? gunzipSync(metaRaw) : metaRaw).toString('utf8')
  );

  const leafCache = new Map();
  function lookupTile(tileId) {
    let e = findEntryInDir(rootEntries, tileId);
    if (!e) return null;
    if (e.runLength === 0) {
      const key = `${e.offset}:${e.length}`;
      let leaf = leafCache.get(key);
      if (!leaf) {
        leaf = deserializeDirectory(
          readRange(leafDirsOffset + e.offset, e.length)
        );
        leafCache.set(key, leaf);
      }
      e = findEntryInDir(leaf, tileId);
      if (!e || e.runLength === 0) return null;
    }
    return e;
  }

  // Collect Siquijor z=7..14 tiles (z0..6 cover all of PH/SE Asia and aren't needed for island basemap)
  const MAX_ZOOM = 14;
  const MIN_ZOOM = 7;
  const wanted = [];
  const zoomCounts = {};
  for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
    const [x0, y0] = lonLatToTileXY(
      z,
      SIQUIJOR_BBOX.minLon,
      SIQUIJOR_BBOX.maxLat
    );
    const [x1, y1] = lonLatToTileXY(
      z,
      SIQUIJOR_BBOX.maxLon,
      SIQUIJOR_BBOX.minLat
    );
    let cnt = 0;
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const tid = zxyToTileId(z, x, y);
        const entry = lookupTile(tid);
        if (entry) {
          wanted.push({
            z,
            x,
            y,
            tileId: tid,
            srcOffset: entry.offset,
            length: entry.length,
          });
          cnt += 1;
        }
      }
    }
    zoomCounts[String(z)] = cnt;
  }
  wanted.sort((a, b) => a.tileId - b.tileId);
  console.log(
    `Found ${wanted.length} Siquijor OSM vector tiles across z${MIN_ZOOM}..z${MAX_ZOOM}.`
  );

  const tileBuffers = [];
  const outEntries = [];
  let cursor = 0;
  for (const w of wanted) {
    const payload = readRange(tileDataOffset + w.srcOffset, w.length);
    tileBuffers.push(payload);
    outEntries.push({
      tileId: w.tileId,
      offset: cursor,
      length: payload.length,
      runLength: 1,
    });
    cursor += payload.length;
  }

  const outMetaObj = {
    ...metaObj,
    name: 'BetterSiquijor Offline OpenStreetMap Vector Tiles (Siquijor Extract)',
    bounds: `${SIQUIJOR_BBOX.minLon},${SIQUIJOR_BBOX.minLat},${SIQUIJOR_BBOX.maxLon},${SIQUIJOR_BBOX.maxLat}`,
    minzoom: String(MIN_ZOOM),
    maxzoom: String(MAX_ZOOM),
  };
  const outMetaBuf = gzipSync(Buffer.from(JSON.stringify(outMetaObj)), {
    level: 9,
  });
  const outRootDirBuf = serializeDirectory(outEntries);
  const allTilesBuf = Buffer.concat(tileBuffers);

  const outHeader = Buffer.alloc(127);
  outHeader.write('PMTiles', 0, 'ascii');
  outHeader[7] = 3;
  const rOff = 127;
  const mOff = rOff + outRootDirBuf.length;
  const lOff = mOff + outMetaBuf.length;
  const tOff = lOff;
  outHeader.writeBigUInt64LE(BigInt(rOff), 8);
  outHeader.writeBigUInt64LE(BigInt(outRootDirBuf.length), 16);
  outHeader.writeBigUInt64LE(BigInt(mOff), 24);
  outHeader.writeBigUInt64LE(BigInt(outMetaBuf.length), 32);
  outHeader.writeBigUInt64LE(BigInt(lOff), 40);
  outHeader.writeBigUInt64LE(0n, 48);
  outHeader.writeBigUInt64LE(BigInt(tOff), 56);
  outHeader.writeBigUInt64LE(BigInt(allTilesBuf.length), 64);
  outHeader.writeBigUInt64LE(BigInt(outEntries.length), 72);
  outHeader.writeBigUInt64LE(BigInt(outEntries.length), 80);
  outHeader.writeBigUInt64LE(BigInt(outEntries.length), 88);
  outHeader[96] = 1; // clustered
  outHeader[97] = 2; // gzip internal
  outHeader[98] = tileComp;
  outHeader[99] = tileType;
  outHeader[100] = MIN_ZOOM;
  outHeader[101] = MAX_ZOOM;
  outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.minLon * 1e7), 102);
  outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.minLat * 1e7), 106);
  outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.maxLon * 1e7), 110);
  outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.maxLat * 1e7), 114);
  outHeader[118] = 11; // center zoom
  outHeader.writeInt32LE(Math.round(123.58 * 1e7), 119);
  outHeader.writeInt32LE(Math.round(9.19 * 1e7), 123);

  mkdirSync('data/geo', { recursive: true });
  const finalBuf = Buffer.concat([
    outHeader,
    outRootDirBuf,
    outMetaBuf,
    allTilesBuf,
  ]);
  writeFileSync(OUTPUT_PMTILES, finalBuf);
  const sha = createHash('sha256').update(finalBuf).digest('hex');

  const manifest = {
    datasetId: 'ph-osm-pmtiles-siquijor',
    bettergovDatasetId: 42,
    bettergovDatasetUrl: DATASET_URL,
    title: 'Philippines OpenStreetMap Vector Tiles — Siquijor Extract (z7–z14)',
    publisher: 'BetterGov.ph / OpenStreetMap contributors / HOT',
    license: 'ODC-ODbL 1.0',
    sourceUrl: SOURCE_URL,
    extractedAt: '2027-01-01',
    vectorLayers: (metaObj.vector_layers || []).map(l => l.id),
    extractedArchive: {
      path: OUTPUT_PMTILES,
      bytes: finalBuf.length,
      sha256: sha,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      tileCount: outEntries.length,
      bbox: SIQUIJOR_BBOX,
      zoomTileCounts: zoomCounts,
    },
  };
  writeFileSync(OUTPUT_MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  console.log(
    `Wrote ${OUTPUT_PMTILES} (${(finalBuf.length / 1024 / 1024).toFixed(2)} MB, ${outEntries.length} tiles, sha=${sha.slice(0, 12)}).`
  );
} finally {
  if (fd !== null) closeSync(fd);
}
