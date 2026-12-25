import { createHash } from 'node:crypto';
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

/**
 * Extracts a self-contained Siquijor Province (PH07061) PMTiles v3 archive
 * from the nationwide Project NOAH Hazard Maps PMTiles dataset
 * (`noah_hazard_maps.pmtiles`), preserving all 9 vector layer definitions
 * and byte-identical MVT feature payloads for Siquijor across zooms 0..14.
 *
 * Usage:
 *   node scripts/import-noah-hazards.mjs /path/to/noah_hazard_maps.pmtiles
 */

const SOURCE_ARG =
  process.argv[2] || '/home/frenz/Downloads/noah_hazard_maps.pmtiles';
const OUTPUT_PMTILES = 'data/hazards/siquijor_noah_hazards.pmtiles';
const OUTPUT_MANIFEST = 'data/hazards/siquijor_noah_manifest.json';

// Siquijor Island is surrounded by >=12 km of open Bohol Sea on all sides
// (island polygons span 123.4519..123.7020 E, 9.0947..9.3011 N).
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
    if ((b & 0x80) === 0) {
      return { value: Number(result), pos: p };
    }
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

function zigzagDecode(n) {
  return (n >>> 1) ^ -(n & 1);
}

function rotateHilbert(n, x, y, rx, ry) {
  let nx = x;
  let ny = y;
  if (ry === 0) {
    if (rx === 1) {
      nx = n - 1 - nx;
      ny = n - 1 - ny;
    }
    return [ny, nx];
  }
  return [nx, ny];
}

export function zxyToTileId(z, x, y) {
  if (z === 0) return 0;
  const acc = Number(((1n << BigInt(z * 2)) - 1n) / 3n);
  const n = 1 << z;
  let tx = x;
  let ty = y;
  let d = 0;
  for (let s = n >> 1; s > 0; s >>= 1) {
    const rx = (tx & s) > 0 ? 1 : 0;
    const ry = (ty & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    [tx, ty] = rotateHilbert(s, tx, ty, rx, ry);
  }
  return acc + d;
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

function tilePixelToLonLat(z, x, y, px, py, extent) {
  const n = 1 << z;
  const lon = ((x + px / extent) / n) * 360 - 180;
  const latRad = Math.atan(
    Math.sinh(Math.PI * (1 - (2 * (y + py / extent)) / n))
  );
  const lat = (latRad * 180) / Math.PI;
  return [lon, lat];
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
    if (r.value === 0 && i > 0) {
      offsets[i] = offsets[i - 1] + lengths[i - 1];
    } else {
      offsets[i] = r.value - 1;
    }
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
  for (const e of entries) {
    writeVarint(e.runLength, out);
  }
  for (const e of entries) {
    writeVarint(e.length, out);
  }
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

function readBytes(fd, offset, length) {
  const buf = Buffer.allocUnsafe(length);
  const bytesRead = readSync(fd, buf, 0, length, offset);
  if (bytesRead !== length) {
    throw new Error(
      `Short read at ${offset}: expected ${length}, got ${bytesRead}`
    );
  }
  return buf;
}

function findEntry(entries, tileId) {
  let lo = 0;
  let hi = entries.length - 1;
  let idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (entries[mid].tileId <= tileId) {
      idx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return idx >= 0 ? entries[idx] : null;
}

function featureIntersectsSiquijor(featureBuf, z, tx, ty, extent) {
  let pos = 0;
  let geomSlice = null;
  while (pos < featureBuf.length) {
    const tagRes = readVarint(featureBuf, pos);
    pos = tagRes.pos;
    const fieldNum = tagRes.value >>> 3;
    const wireType = tagRes.value & 7;
    if (wireType === 0) {
      pos = readVarint(featureBuf, pos).pos;
    } else if (wireType === 2) {
      const lenRes = readVarint(featureBuf, pos);
      pos = lenRes.pos;
      if (fieldNum === 4) {
        geomSlice = featureBuf.subarray(pos, pos + lenRes.value);
      }
      pos += lenRes.value;
    } else if (wireType === 5) {
      pos += 4;
    } else if (wireType === 1) {
      pos += 8;
    } else {
      throw new Error(`Unexpected wireType ${wireType} in feature`);
    }
  }
  if (!geomSlice) return false;

  let gp = 0;
  let cx = 0;
  let cy = 0;
  let fMinLon = Infinity;
  let fMaxLon = -Infinity;
  let fMinLat = Infinity;
  let fMaxLat = -Infinity;

  while (gp < geomSlice.length) {
    const cmdRes = readVarint(geomSlice, gp);
    gp = cmdRes.pos;
    const cmd = cmdRes.value & 7;
    const count = cmdRes.value >>> 3;
    if (cmd === 1 || cmd === 2) {
      for (let i = 0; i < count; i++) {
        const dxRes = readVarint(geomSlice, gp);
        gp = dxRes.pos;
        const dyRes = readVarint(geomSlice, gp);
        gp = dyRes.pos;
        cx += zigzagDecode(dxRes.value);
        cy += zigzagDecode(dyRes.value);
        const [lon, lat] = tilePixelToLonLat(z, tx, ty, cx, cy, extent);
        if (
          lon >= SIQUIJOR_BBOX.minLon &&
          lon <= SIQUIJOR_BBOX.maxLon &&
          lat >= SIQUIJOR_BBOX.minLat &&
          lat <= SIQUIJOR_BBOX.maxLat
        ) {
          return true;
        }
        if (lon < fMinLon) fMinLon = lon;
        if (lon > fMaxLon) fMaxLon = lon;
        if (lat < fMinLat) fMinLat = lat;
        if (lat > fMaxLat) fMaxLat = lat;
      }
    }
  }

  // Fallback bbox check in case a low-zoom generalized polygon straddles the island
  return (
    fMaxLon >= SIQUIJOR_BBOX.minLon &&
    fMinLon <= SIQUIJOR_BBOX.maxLon &&
    fMaxLat >= SIQUIJOR_BBOX.minLat &&
    fMinLat <= SIQUIJOR_BBOX.maxLat &&
    fMaxLon - fMinLon < 0.8 &&
    fMaxLat - fMinLat < 0.8
  );
}

function encodeLengthDelimitedField(fieldNum, payloadBuf) {
  const prefix = [];
  writeVarint((fieldNum << 3) | 2, prefix);
  writeVarint(payloadBuf.length, prefix);
  return Buffer.concat([Buffer.from(prefix), payloadBuf]);
}

function filterMvtTileToSiquijor(mvtBuf, z, tx, ty, layerStats) {
  let pos = 0;
  const keptLayerMessages = [];

  while (pos < mvtBuf.length) {
    const tagStart = pos;
    const tagRes = readVarint(mvtBuf, pos);
    pos = tagRes.pos;
    const fieldNum = tagRes.value >>> 3;
    const wireType = tagRes.value & 7;

    if (wireType === 2) {
      const lenRes = readVarint(mvtBuf, pos);
      pos = lenRes.pos;
      const sub = mvtBuf.subarray(pos, pos + lenRes.value);
      pos += lenRes.value;

      if (fieldNum === 3) {
        // Parse MVT Layer
        let sp = 0;
        let extent = 4096;
        let layerName = '';
        const otherFields = [];
        const rawFeatures = [];

        while (sp < sub.length) {
          const fStart = sp;
          const stagRes = readVarint(sub, sp);
          sp = stagRes.pos;
          const sfn = stagRes.value >>> 3;
          const swt = stagRes.value & 7;

          if (swt === 0) {
            const vRes = readVarint(sub, sp);
            sp = vRes.pos;
            if (sfn === 5) extent = vRes.value;
            otherFields.push(sub.subarray(fStart, sp));
          } else if (swt === 2) {
            const slenRes = readVarint(sub, sp);
            sp = slenRes.pos;
            const chunk = sub.subarray(sp, sp + slenRes.value);
            sp += slenRes.value;
            if (sfn === 2) {
              rawFeatures.push({
                rawField: sub.subarray(fStart, sp),
                featurePayload: chunk,
              });
            } else {
              if (sfn === 1) layerName = chunk.toString('utf8');
              otherFields.push(sub.subarray(fStart, sp));
            }
          } else if (swt === 5) {
            sp += 4;
            otherFields.push(sub.subarray(fStart, sp));
          } else if (swt === 1) {
            sp += 8;
            otherFields.push(sub.subarray(fStart, sp));
          }
        }

        const keptFeatures = rawFeatures.filter(f =>
          featureIntersectsSiquijor(f.featurePayload, z, tx, ty, extent)
        );

        if (keptFeatures.length > 0) {
          if (z === 14) {
            layerStats[layerName] =
              (layerStats[layerName] || 0) + keptFeatures.length;
          }
          const rebuiltLayer = Buffer.concat([
            ...otherFields,
            ...keptFeatures.map(f => f.rawField),
          ]);
          keptLayerMessages.push(encodeLengthDelimitedField(3, rebuiltLayer));
        }
      } else {
        keptLayerMessages.push(mvtBuf.subarray(tagStart, pos));
      }
    } else if (wireType === 0) {
      pos = readVarint(mvtBuf, pos).pos;
    } else if (wireType === 5) {
      pos += 4;
    } else if (wireType === 1) {
      pos += 8;
    }
  }

  if (keptLayerMessages.length === 0) return null;
  return Buffer.concat(keptLayerMessages);
}

function hashFileSha256(filePath, fd, size) {
  const hash = createHash('sha256');
  const chunkSize = 16 * 1024 * 1024;
  const buf = Buffer.allocUnsafe(Math.min(chunkSize, size));
  let offset = 0;
  while (offset < size) {
    const toRead = Math.min(buf.length, size - offset);
    const n = readSync(fd, buf, 0, toRead, offset);
    if (n <= 0) break;
    hash.update(buf.subarray(0, n));
    offset += n;
  }
  return hash.digest('hex');
}

function main() {
  if (!existsSync(SOURCE_ARG)) {
    throw new Error(`Source PMTiles file not found: ${SOURCE_ARG}`);
  }

  const stat = statSync(SOURCE_ARG);
  const fd = openSync(SOURCE_ARG, 'r');

  try {
    console.log(
      `Reading Project NOAH PMTiles archive: ${SOURCE_ARG} (${(stat.size / 1024 / 1024 / 1024).toFixed(2)} GB)`
    );

    const header = readBytes(fd, 0, 127);
    const magic = header.subarray(0, 7).toString('ascii');
    const version = header[7];
    if (magic !== 'PMTiles' || version !== 3) {
      throw new Error(`Expected PMTiles v3, found ${magic} v${version}`);
    }

    const rootDirOffset = Number(header.readBigUInt64LE(8));
    const rootDirLen = Number(header.readBigUInt64LE(16));
    const jsonMetaOffset = Number(header.readBigUInt64LE(24));
    const jsonMetaLen = Number(header.readBigUInt64LE(32));
    const leafDirsOffset = Number(header.readBigUInt64LE(40));
    const tileDataOffset = Number(header.readBigUInt64LE(56));
    const internalComp = header[97];
    const tileComp = header[98];
    const tileType = header[99];
    const minZoom = header[100];
    const maxZoom = header[101];

    if (internalComp !== 2 || tileComp !== 2 || tileType !== 1) {
      throw new Error(
        `Unexpected PMTiles compression/type: internal=${internalComp}, tile=${tileComp}, type=${tileType}`
      );
    }

    const sourceMetaRaw = gunzipSync(
      readBytes(fd, jsonMetaOffset, jsonMetaLen)
    );
    const sourceMeta = JSON.parse(sourceMetaRaw.toString('utf8'));
    const rootEntries = deserializeDirectory(
      readBytes(fd, rootDirOffset, rootDirLen)
    );
    const leafCache = new Map();

    function lookupSourceTile(tileId) {
      const rEntry = findEntry(rootEntries, tileId);
      if (!rEntry) return null;
      if (rEntry.runLength > 0) {
        return tileId < rEntry.tileId + rEntry.runLength ? rEntry : null;
      }
      let leaf = leafCache.get(rEntry.offset);
      if (!leaf) {
        leaf = deserializeDirectory(
          readBytes(fd, leafDirsOffset + rEntry.offset, rEntry.length)
        );
        leafCache.set(rEntry.offset, leaf);
      }
      const lEntry = findEntry(leaf, tileId);
      if (!lEntry) return null;
      return lEntry.runLength > 0 && tileId < lEntry.tileId + lEntry.runLength
        ? lEntry
        : null;
    }

    const extractedTiles = [];
    const z14LayerFeatureCounts = {};
    const zoomCounts = {};

    for (let z = minZoom; z <= maxZoom; z++) {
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
      let zKept = 0;

      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          const tileId = zxyToTileId(z, x, y);
          const entry = lookupSourceTile(tileId);
          if (!entry) continue;

          const compressedTile = readBytes(
            fd,
            tileDataOffset + entry.offset,
            entry.length
          );
          const mvt = gunzipSync(compressedTile);
          const filteredMvt = filterMvtTileToSiquijor(
            mvt,
            z,
            x,
            y,
            z14LayerFeatureCounts
          );
          if (!filteredMvt) continue;

          const recompressed = gzipSync(filteredMvt, { level: 9 });
          extractedTiles.push({
            tileId,
            z,
            x,
            y,
            data: recompressed,
          });
          zKept++;
        }
      }
      zoomCounts[z] = zKept;
    }

    extractedTiles.sort((a, b) => a.tileId - b.tileId);

    // Deduplicate identical compressed tile payloads if any
    const contentOffsetByHash = new Map();
    const tileChunks = [];
    let currentDataOffset = 0;
    let numUniqueContents = 0;

    const outEntries = extractedTiles.map(t => {
      const digest = createHash('sha256').update(t.data).digest('hex');
      const existing = contentOffsetByHash.get(digest);
      if (existing) {
        return {
          tileId: t.tileId,
          offset: existing.offset,
          length: existing.length,
          runLength: 1,
        };
      }
      const offset = currentDataOffset;
      const length = t.data.length;
      contentOffsetByHash.set(digest, { offset, length });
      tileChunks.push(t.data);
      currentDataOffset += length;
      numUniqueContents++;
      return {
        tileId: t.tileId,
        offset,
        length,
        runLength: 1,
      };
    });

    console.log('Computing SHA-256 of source nationwide PMTiles archive...');
    const sourceSha256 = hashFileSha256(SOURCE_ARG, fd, stat.size);

    const outMetadata = {
      name: 'Project NOAH Hazard Maps — Siquijor Province (PH07061) Extract',
      description:
        'Siquijor Island vector tile subset (zooms 0–14) extracted from the Project NOAH / UP Resilience Institute / BetterGov.ph nationwide hazard maps PMTiles archive.',
      format: 'pbf',
      type: 'overlay',
      version: '2',
      attribution:
        'Project NOAH / UP Resilience Institute / DOST / PAGASA / UP NIGS via BetterGov.ph (ODC-ODbL 1.0)',
      antimeridian_adjusted_bounds: `${SIQUIJOR_BBOX.minLon},${SIQUIJOR_BBOX.minLat},${SIQUIJOR_BBOX.maxLon},${SIQUIJOR_BBOX.maxLat}`,
      vector_layers: sourceMeta.vector_layers,
      siquijor_extract: {
        province: 'Siquijor',
        psgcProvince: '0706100000',
        ochaAdm2Pcode: 'PH07061',
        bbox: SIQUIJOR_BBOX,
        sourceFile: 'noah_hazard_maps.pmtiles',
        sourceBytes: stat.size,
        sourceSha256,
        z14FeatureCounts: z14LayerFeatureCounts,
        zoomTileCounts: zoomCounts,
      },
    };

    const compressedDir = serializeDirectory(outEntries);
    const compressedMeta = gzipSync(
      Buffer.from(JSON.stringify(outMetadata), 'utf8'),
      { level: 9 }
    );
    const tileDataBuf = Buffer.concat(tileChunks);

    const outHeader = Buffer.alloc(127);
    outHeader.write('PMTiles', 0, 'ascii');
    outHeader[7] = 3; // version 3

    const outRootOffset = 127;
    const outRootLen = compressedDir.length;
    const outMetaOffset = outRootOffset + outRootLen;
    const outMetaLen = compressedMeta.length;
    const outLeafOffset = outMetaOffset + outMetaLen;
    const outLeafLen = 0;
    const outTileOffset = outLeafOffset + outLeafLen;
    const outTileLen = tileDataBuf.length;

    outHeader.writeBigUInt64LE(BigInt(outRootOffset), 8);
    outHeader.writeBigUInt64LE(BigInt(outRootLen), 16);
    outHeader.writeBigUInt64LE(BigInt(outMetaOffset), 24);
    outHeader.writeBigUInt64LE(BigInt(outMetaLen), 32);
    outHeader.writeBigUInt64LE(BigInt(outLeafOffset), 40);
    outHeader.writeBigUInt64LE(BigInt(outLeafLen), 48);
    outHeader.writeBigUInt64LE(BigInt(outTileOffset), 56);
    outHeader.writeBigUInt64LE(BigInt(outTileLen), 64);
    outHeader.writeBigUInt64LE(BigInt(outEntries.length), 72);
    outHeader.writeBigUInt64LE(BigInt(outEntries.length), 80);
    outHeader.writeBigUInt64LE(BigInt(numUniqueContents), 88);

    outHeader[96] = 1; // clustered
    outHeader[97] = 2; // internal compression: gzip
    outHeader[98] = 2; // tile compression: gzip
    outHeader[99] = 1; // tile type: MVT
    outHeader[100] = minZoom;
    outHeader[101] = maxZoom;

    outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.minLon * 1e7), 102);
    outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.minLat * 1e7), 106);
    outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.maxLon * 1e7), 110);
    outHeader.writeInt32LE(Math.round(SIQUIJOR_BBOX.maxLat * 1e7), 114);
    outHeader[118] = 11; // center zoom
    outHeader.writeInt32LE(Math.round(123.585 * 1e7), 119);
    outHeader.writeInt32LE(Math.round(9.198 * 1e7), 123);

    const finalArchive = Buffer.concat([
      outHeader,
      compressedDir,
      compressedMeta,
      tileDataBuf,
    ]);
    const extractSha256 = createHash('sha256')
      .update(finalArchive)
      .digest('hex');

    mkdirSync('data/hazards', { recursive: true });
    writeFileSync(OUTPUT_PMTILES, finalArchive);

    const manifest = {
      datasetId: 'project-noah-hazard-maps-siquijor',
      title: 'Project NOAH Hazard Maps — Siquijor Province (PH07061) Extract',
      publisher: 'BetterGov.ph',
      originalPublisher:
        'Project NOAH / University of the Philippines Resilience Institute (UP NOAH Center) / DOST / PAGASA / UP NIGS',
      datasetUrl: 'https://data.bettergov.ph/datasets/22',
      datasetCardUrl:
        'https://huggingface.co/datasets/bettergovph/project-noah-hazard-maps',
      license: 'Open Data Commons Open Database License (ODC-ODbL 1.0)',
      licenseUrl: 'https://opendatacommons.org/licenses/odbl/1.0/',
      extractedAt: '2026-12-26',
      sourceArchive: {
        fileName: 'noah_hazard_maps.pmtiles',
        bytes: stat.size,
        sha256: sourceSha256,
      },
      extractedArchive: {
        path: OUTPUT_PMTILES,
        bytes: finalArchive.length,
        sha256: extractSha256,
        minZoom,
        maxZoom,
        addressedTiles: outEntries.length,
        uniqueTileContents: numUniqueContents,
        bbox: SIQUIJOR_BBOX,
        zoomTileCounts: zoomCounts,
        z14FeatureCounts: z14LayerFeatureCounts,
      },
    };

    writeFileSync(OUTPUT_MANIFEST, JSON.stringify(manifest, null, 2) + '\n');

    console.log(
      `Extracted ${outEntries.length} Siquijor MVT tiles (z${minZoom}..z${maxZoom}) into ${OUTPUT_PMTILES} (${(finalArchive.length / 1024 / 1024).toFixed(2)} MB, sha256=${extractSha256.slice(0, 16)}...)`
    );
  } finally {
    closeSync(fd);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
