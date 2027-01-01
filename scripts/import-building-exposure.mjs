// Opt-in refresh only. Site builds use the checked-in Siquijor building exposure extract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { parquetReadObjects } from 'hyparquet';
import { zxyToTileId } from './import-noah-hazards.mjs';

/**
 * Screens all Siquijor Province (adm2_pcode == PH07061) OpenStreetMap buildings
 * from BetterGov.ph Dataset 40 against Siquijor's checked-in Project NOAH z14
 * hazard tiles (Dataset 22) and joins them to Dataset 23 barangay boundaries.
 *
 * Outputs compact per-municipality and per-barangay exposure summaries at
 * `data/hazards/siquijor_building_exposure.json` without shipping raw building
 * footprints to browsers.
 *
 * Usage:
 *   npm run data:import:buildings -- /path/to/ds40_buildings_siquijor.parquet
 */

const PMTILES_FILE = 'data/hazards/siquijor_noah_hazards.pmtiles';
const MANIFEST_FILE = 'data/hazards/siquijor_noah_manifest.json';
const OUTPUT_FILE = 'data/hazards/siquijor_building_exposure.json';
const DATASET_URL = 'https://data.bettergov.ph/datasets/40';
const SOURCE_PARQUET_URL =
  'https://production-raw-data-api.s3.amazonaws.com/ISO3/PHL/_layers/osm/buildings.parquet';

const LAYERS = [
  'landslide',
  'debris_flow',
  'storm_surge_ssa1',
  'storm_surge_ssa2',
  'storm_surge_ssa3',
  'storm_surge_ssa4',
];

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

function zigzagDecode(n) {
  return (n >>> 1) ^ -(n & 1);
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

function parseMvtBuffer(mvtBuf) {
  const layers = {};
  let pos = 0;
  while (pos < mvtBuf.length) {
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
        let sp = 0;
        let layerName = '';
        let extent = 4096;
        const rawFeatures = [];
        const keys = [];
        const values = [];
        while (sp < sub.length) {
          const stagRes = readVarint(sub, sp);
          sp = stagRes.pos;
          const sfn = stagRes.value >>> 3;
          const swt = stagRes.value & 7;
          if (swt === 0) {
            const vRes = readVarint(sub, sp);
            sp = vRes.pos;
            if (sfn === 5) extent = vRes.value;
          } else if (swt === 2) {
            const slenRes = readVarint(sub, sp);
            sp = slenRes.pos;
            const chunk = sub.subarray(sp, sp + slenRes.value);
            sp += slenRes.value;
            if (sfn === 1) layerName = chunk.toString('utf8');
            else if (sfn === 2) rawFeatures.push(chunk);
            else if (sfn === 3) keys.push(chunk.toString('utf8'));
            else if (sfn === 4) {
              let vp = 0;
              let val = null;
              while (vp < chunk.length) {
                const vt = readVarint(chunk, vp);
                vp = vt.pos;
                const vfn = vt.value >>> 3;
                const vwt = vt.value & 7;
                if (vwt === 2) {
                  const vl = readVarint(chunk, vp);
                  vp = vl.pos;
                  val = chunk.subarray(vp, vp + vl.value).toString('utf8');
                  vp += vl.value;
                } else if (vwt === 5) {
                  val = chunk.readFloatLE(vp);
                  vp += 4;
                } else if (vwt === 1) {
                  val = chunk.readDoubleLE(vp);
                  vp += 8;
                } else if (vwt === 0) {
                  const vv = readVarint(chunk, vp);
                  vp = vv.pos;
                  if (vfn === 4 || vfn === 5) val = vv.value;
                  else if (vfn === 6) val = zigzagDecode(vv.value);
                  else if (vfn === 7) val = Boolean(vv.value);
                }
              }
              values.push(val);
            }
          } else if (swt === 5) sp += 4;
          else if (swt === 1) sp += 8;
        }
        layers[layerName] = rawFeatures.map(rf => {
          let fp = 0;
          const tags = [];
          const geomCmds = [];
          while (fp < rf.length) {
            const ft = readVarint(rf, fp);
            fp = ft.pos;
            const ffn = ft.value >>> 3;
            const fwt = ft.value & 7;
            if (fwt === 0) fp = readVarint(rf, fp).pos;
            else if (fwt === 2) {
              const fl = readVarint(rf, fp);
              fp = fl.pos;
              const endp = fp + fl.value;
              if (ffn === 2) {
                while (fp < endp) {
                  const tv = readVarint(rf, fp);
                  fp = tv.pos;
                  tags.push(tv.value);
                }
              } else if (ffn === 4) {
                while (fp < endp) {
                  const gv = readVarint(rf, fp);
                  fp = gv.pos;
                  geomCmds.push(gv.value);
                }
              }
              fp = endp;
            } else if (fwt === 5) fp += 4;
            else if (fwt === 1) fp += 8;
          }
          const props = {};
          for (let i = 0; i < tags.length; i += 2) {
            props[keys[tags[i]]] = values[tags[i + 1]];
          }
          const rings = [];
          let curr = [];
          let cx = 0;
          let cy = 0;
          let gi = 0;
          while (gi < geomCmds.length) {
            const cmdInt = geomCmds[gi++];
            const cmd = cmdInt & 7;
            const cnt = cmdInt >>> 3;
            if (cmd === 1) {
              if (curr.length > 0) {
                rings.push(curr);
                curr = [];
              }
              for (let k = 0; k < cnt; k++) {
                cx += zigzagDecode(geomCmds[gi++]);
                cy += zigzagDecode(geomCmds[gi++]);
                curr.push([cx, cy]);
              }
            } else if (cmd === 2) {
              for (let k = 0; k < cnt; k++) {
                cx += zigzagDecode(geomCmds[gi++]);
                cy += zigzagDecode(geomCmds[gi++]);
                curr.push([cx, cy]);
              }
            } else if (cmd === 7 && curr.length > 0) {
              rings.push(curr);
              curr = [];
            }
          }
          if (curr.length > 0) rings.push(curr);
          const rawLevel = Number(
            props.HAZ ??
              props.Var ??
              props.LH ??
              props.level ??
              props.class ??
              0
          );
          return {
            level: rawLevel >= 1 && rawLevel <= 3 ? rawLevel : 0,
            rings,
            extent,
          };
        });
      }
    } else if (wireType === 0) pos = readVarint(mvtBuf, pos).pos;
    else if (wireType === 5) pos += 4;
    else if (wireType === 1) pos += 8;
  }
  return layers;
}

function pointInRings(px, py, rings) {
  let inside = false;
  for (const ring of rings) {
    const n = ring.length;
    if (n < 3) continue;
    let j = n - 1;
    for (let i = 0; i < n; i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (
        yi > py !== yj > py &&
        px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
      ) {
        inside = !inside;
      }
      j = i;
    }
  }
  return inside;
}

function lonLatToTilePixel(z, lon, lat, extent = 4096) {
  const n = 1 << z;
  const fx = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const fy = ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n;
  const tx = Math.floor(fx);
  const ty = Math.floor(fy);
  return { tx, ty, px: (fx - tx) * extent, py: (fy - ty) * extent };
}

function pointInGeoRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-18) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

function pointInGeoFeature(lon, lat, feat) {
  const [minLon, minLat, maxLon, maxLat] = feat.properties.bbox;
  if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat)
    return false;
  const g = feat.geometry;
  if (g.type === 'Polygon') {
    if (!pointInGeoRing(lon, lat, g.coordinates[0])) return false;
    for (let h = 1; h < g.coordinates.length; h++) {
      if (pointInGeoRing(lon, lat, g.coordinates[h])) return false;
    }
    return true;
  }
  if (g.type === 'MultiPolygon') {
    for (const poly of g.coordinates) {
      if (pointInGeoRing(lon, lat, poly[0])) {
        let inHole = false;
        for (let h = 1; h < poly.length; h++) {
          if (pointInGeoRing(lon, lat, poly[h])) inHole = true;
        }
        if (!inHole) return true;
      }
    }
  }
  return false;
}

// 1. Load z14 NOAH PMTiles
const manifest = JSON.parse(readFileSync(MANIFEST_FILE, 'utf8'));
const archiveBuf = readFileSync(PMTILES_FILE);
const rootDirOffset = Number(archiveBuf.readBigUInt64LE(8));
const rootDirLen = Number(archiveBuf.readBigUInt64LE(16));
const tileDataOffset = Number(archiveBuf.readBigUInt64LE(56));
const dirEntries = deserializeDirectory(
  archiveBuf.subarray(rootDirOffset, rootDirOffset + rootDirLen)
);
const entryByTileId = new Map(dirEntries.map(e => [e.tileId, e]));
const tileCache = new Map();

function getTile(tx, ty) {
  const key = `${tx},${ty}`;
  if (tileCache.has(key)) return tileCache.get(key);
  const entry = entryByTileId.get(zxyToTileId(14, tx, ty));
  if (!entry) {
    tileCache.set(key, null);
    return null;
  }
  const mvt = gunzipSync(
    archiveBuf.subarray(
      tileDataOffset + entry.offset,
      tileDataOffset + entry.offset + entry.length
    )
  );
  const parsed = parseMvtBuffer(mvt);
  tileCache.set(key, parsed);
  return parsed;
}

function screenPoint(lon, lat) {
  const { tx, ty, px, py } = lonLatToTilePixel(14, lon, lat, 4096);
  const tile = getTile(tx, ty);
  const res = {
    landslide: 0,
    debris_flow: 0,
    storm_surge_ssa1: 0,
    storm_surge_ssa2: 0,
    storm_surge_ssa3: 0,
    storm_surge_ssa4: 0,
  };
  if (!tile) return res;
  for (const layerId of LAYERS) {
    const feats = tile[layerId];
    if (!feats) continue;
    let maxLvl = 0;
    for (const f of feats) {
      if (f.level <= maxLvl) continue;
      if (pointInRings(px, py, f.rings)) maxLvl = f.level;
    }
    res[layerId] = maxLvl;
  }
  return res;
}

// 2. Load buildings parquet (local pre-extracted Siquijor parquet)
const inputPath = process.argv[2];
assert(
  inputPath && existsSync(inputPath),
  'Provide path to Siquijor buildings parquet (e.g., ds40_buildings_siquijor.parquet)'
);
const parquetBuf = readFileSync(inputPath);
const parquetSha = createHash('sha256').update(parquetBuf).digest('hex');
const rows = await parquetReadObjects({
  file: parquetBuf.buffer.slice(
    parquetBuf.byteOffset,
    parquetBuf.byteOffset + parquetBuf.byteLength
  ),
});
console.log(`Loaded ${rows.length} Siquijor OSM buildings from ${inputPath}`);

// 3. Load Dataset 23 barangay boundaries + census
const census = JSON.parse(readFileSync('data/records/census.json', 'utf8'));
const brgyGeo = JSON.parse(
  readFileSync('data/geo/siquijor_boundaries_barangays.geojson', 'utf8')
);
const brgyByPsgc = new Map(brgyGeo.features.map(f => [f.properties.psgc, f]));

const emptyBucket = () => ({
  totalBuildings: 0,
  totalAreaSqm: 0,
  anyHazard: 0,
  landslideLow: 0,
  landslideMedium: 0,
  landslideHigh: 0,
  landslideAny: 0,
  debrisFlow: 0,
  ssa1: 0,
  ssa2: 0,
  ssa3: 0,
  ssa4: 0,
  ssa4High: 0,
});

const provinceStats = emptyBucket();
const byMunicipality = new Map(
  census.municipalities.map(m => [
    m.name,
    {
      municipality: m.name,
      slug: m.slug,
      psgc: m.psgc,
      population2024: m.population,
      ...emptyBucket(),
    },
  ])
);
const byBarangay = new Map(
  census.municipalities.flatMap(m =>
    m.barangays.map(b => [
      b.psgc,
      {
        psgc: b.psgc,
        barangay: b.name,
        municipality: m.name,
        municipalitySlug: m.slug,
        population2024: b.population,
        ...emptyBucket(),
      },
    ])
  )
);

function addToBucket(bucket, areaSqm, exp) {
  bucket.totalBuildings += 1;
  bucket.totalAreaSqm += areaSqm;
  const ls = exp.landslide;
  const hasLs = ls > 0 || exp.debris_flow > 0;
  const hasSsa =
    exp.storm_surge_ssa4 > 0 ||
    exp.storm_surge_ssa3 > 0 ||
    exp.storm_surge_ssa2 > 0 ||
    exp.storm_surge_ssa1 > 0;
  if (hasLs || hasSsa) bucket.anyHazard += 1;
  if (ls === 1) bucket.landslideLow += 1;
  else if (ls === 2) bucket.landslideMedium += 1;
  else if (ls === 3) bucket.landslideHigh += 1;
  if (hasLs) bucket.landslideAny += 1;
  if (exp.debris_flow > 0) bucket.debrisFlow += 1;
  if (exp.storm_surge_ssa1 > 0) bucket.ssa1 += 1;
  if (exp.storm_surge_ssa2 > 0) bucket.ssa2 += 1;
  if (exp.storm_surge_ssa3 > 0) bucket.ssa3 += 1;
  if (exp.storm_surge_ssa4 > 0) bucket.ssa4 += 1;
  if (exp.storm_surge_ssa4 === 3) bucket.ssa4High += 1;
}

let spatiallyMatched = 0;
let adm4Matched = 0;
let fallbackMatched = 0;

for (const row of rows) {
  const lon = Number(row.lon);
  const lat = Number(row.lat);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
  const areaSqm = Number.isFinite(Number(row.area_sqm))
    ? Number(row.area_sqm)
    : 0;

  // Resolve barangay PSGC: prefer exact polygon match, fallback to adm4_pcode -> 18061..., then nearest centroid
  let brgyFeat = brgyGeo.features.find(f => pointInGeoFeature(lon, lat, f));
  if (brgyFeat) {
    spatiallyMatched += 1;
  } else if (row.adm4_pcode && /^PH07061\d{5}$/.test(String(row.adm4_pcode))) {
    const nir = '18' + String(row.adm4_pcode).slice(4);
    brgyFeat = brgyByPsgc.get(nir) || null;
    if (brgyFeat) adm4Matched += 1;
  }
  if (!brgyFeat) {
    let best = null;
    let bestD = Infinity;
    for (const f of brgyGeo.features) {
      const d = Math.hypot(
        lon - f.properties.centroidLon,
        lat - f.properties.centroidLat
      );
      if (d < bestD) {
        bestD = d;
        best = f;
      }
    }
    brgyFeat = best;
    fallbackMatched += 1;
  }

  const exp = screenPoint(lon, lat);
  addToBucket(provinceStats, areaSqm, exp);
  const mBucket = byMunicipality.get(brgyFeat.properties.municipality);
  if (mBucket) addToBucket(mBucket, areaSqm, exp);
  const bBucket = byBarangay.get(brgyFeat.properties.psgc);
  if (bBucket) addToBucket(bBucket, areaSqm, exp);
}

const finalize = b => ({
  ...b,
  totalAreaSqm: Math.round(b.totalAreaSqm),
  pctAnyHazard:
    b.totalBuildings > 0
      ? Number(((100 * b.anyHazard) / b.totalBuildings).toFixed(1))
      : 0,
  pctLandslideHigh:
    b.totalBuildings > 0
      ? Number(((100 * b.landslideHigh) / b.totalBuildings).toFixed(1))
      : 0,
  pctSsa4:
    b.totalBuildings > 0
      ? Number(((100 * b.ssa4) / b.totalBuildings).toFixed(1))
      : 0,
});

const out = {
  metadata: {
    title: 'Siquijor Building-Level Project NOAH Hazard Exposure Summary',
    bettergovBuildingsDatasetId: 40,
    bettergovBuildingsDatasetUrl: DATASET_URL,
    buildingsSourceUrl: SOURCE_PARQUET_URL,
    buildingsSubsetSha256: parquetSha,
    noahDatasetId: 22,
    noahDatasetUrl: manifest.datasetUrl,
    noahArchiveSha256: manifest.extractedArchive.sha256,
    boundariesDatasetId: 23,
    license: 'ODC-ODbL 1.0',
    extractedAt: '2027-01-01',
    screenedBuildings: provinceStats.totalBuildings,
    barangaysWithMappedBuildings: [...byBarangay.values()].filter(
      b => b.totalBuildings > 0
    ).length,
    matchingSummary: { spatiallyMatched, adm4Matched, fallbackMatched },
    caveat:
      'Counts reflect buildings mapped in OpenStreetMap (HOTOSM Philippines Buildings, Dataset 40) as of the 2026-10-12 snapshot—not a complete census of all structures. Mapping density varies sharply across municipalities (for example, Lazi has significantly higher OSM building coverage than Enrique Villanueva). Exposure is screened by intersecting building centroids with Project NOAH z14 MVT landslide and storm surge polygons.',
  },
  province: finalize(provinceStats),
  byMunicipality: [...byMunicipality.values()].map(finalize),
  byBarangay: [...byBarangay.values()]
    .map(finalize)
    .sort(
      (a, b) =>
        b.anyHazard - a.anyHazard ||
        b.totalBuildings - a.totalBuildings ||
        a.psgc.localeCompare(b.psgc)
    ),
};

mkdirSync('data/hazards', { recursive: true });
writeFileSync(OUTPUT_FILE, JSON.stringify(out, null, 2) + '\n');
console.log(
  `Screened ${out.province.totalBuildings} OSM buildings: ${out.province.anyHazard} (${out.province.pctAnyHazard}%) in mapped NOAH zones (${out.province.landslideHigh} high landslide, ${out.province.ssa4} SSA 4 storm surge).`
);
