import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { generatedJson } from './generated-json.mjs';
import { zxyToTileId } from '../import-noah-hazards.mjs';

const PMTILES_FILE = 'data/hazards/siquijor_noah_hazards.pmtiles';
const MANIFEST_FILE = 'data/hazards/siquijor_noah_manifest.json';

const ALL_LAYERS = [
  'landslide',
  'debris_flow',
  'storm_surge_ssa1',
  'storm_surge_ssa2',
  'storm_surge_ssa3',
  'storm_surge_ssa4',
  'flood_5yr',
  'flood_25yr',
  'flood_100yr',
];

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');
const csvCell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';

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

function tilePixelToLonLat(z, x, y, px, py, extent) {
  const n = 1 << z;
  const lon = ((x + px / extent) / n) * 360 - 180;
  const latRad = Math.atan(
    Math.sinh(Math.PI * (1 - (2 * (y + py / extent)) / n))
  );
  const lat = (latRad * 180) / Math.PI;
  return [lon, lat];
}

function lonLatToTilePixel(z, lon, lat, extent = 4096) {
  const n = 1 << z;
  const fx = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const fy = ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n;
  const tx = Math.floor(fx);
  const ty = Math.floor(fy);
  return {
    tx,
    ty,
    px: (fx - tx) * extent,
    py: (fy - ty) * extent,
  };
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

            if (sfn === 1) {
              layerName = chunk.toString('utf8');
            } else if (sfn === 2) {
              rawFeatures.push(chunk);
            } else if (sfn === 3) {
              keys.push(chunk.toString('utf8'));
            } else if (sfn === 4) {
              let vp = 0;
              let val = null;
              while (vp < chunk.length) {
                const vtagRes = readVarint(chunk, vp);
                vp = vtagRes.pos;
                const vfn = vtagRes.value >>> 3;
                const vwt = vtagRes.value & 7;
                if (vwt === 2) {
                  const vlRes = readVarint(chunk, vp);
                  vp = vlRes.pos;
                  val = chunk.subarray(vp, vp + vlRes.value).toString('utf8');
                  vp += vlRes.value;
                } else if (vwt === 5) {
                  val = chunk.readFloatLE(vp);
                  vp += 4;
                } else if (vwt === 1) {
                  val = chunk.readDoubleLE(vp);
                  vp += 8;
                } else if (vwt === 0) {
                  const vvRes = readVarint(chunk, vp);
                  vp = vvRes.pos;
                  if (vfn === 4 || vfn === 5) val = vvRes.value;
                  else if (vfn === 6) val = zigzagDecode(vvRes.value);
                  else if (vfn === 7) val = Boolean(vvRes.value);
                }
              }
              values.push(val);
            }
          } else if (swt === 5) {
            sp += 4;
          } else if (swt === 1) {
            sp += 8;
          }
        }

        const parsedFeatures = rawFeatures.map(rf => {
          let fp = 0;
          let geomType = 0;
          const tags = [];
          const geomCmds = [];

          while (fp < rf.length) {
            const ftagRes = readVarint(rf, fp);
            fp = ftagRes.pos;
            const ffn = ftagRes.value >>> 3;
            const fwt = ftagRes.value & 7;
            if (fwt === 0) {
              const fvRes = readVarint(rf, fp);
              fp = fvRes.pos;
              if (ffn === 3) geomType = fvRes.value;
            } else if (fwt === 2) {
              const flRes = readVarint(rf, fp);
              fp = flRes.pos;
              const endp = fp + flRes.value;
              if (ffn === 2) {
                while (fp < endp) {
                  const tvRes = readVarint(rf, fp);
                  fp = tvRes.pos;
                  tags.push(tvRes.value);
                }
              } else if (ffn === 4) {
                while (fp < endp) {
                  const gvRes = readVarint(rf, fp);
                  fp = gvRes.pos;
                  geomCmds.push(gvRes.value);
                }
              }
              fp = endp;
            } else if (fwt === 5) {
              fp += 4;
            } else if (fwt === 1) {
              fp += 8;
            }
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
            } else if (cmd === 7) {
              if (curr.length > 0) {
                rings.push(curr);
                curr = [];
              }
            }
          }
          if (curr.length > 0) rings.push(curr);

          return { geomType, props, rings, extent };
        });

        layers[layerName] = parsedFeatures;
      }
    } else if (wireType === 0) {
      pos = readVarint(mvtBuf, pos).pos;
    } else if (wireType === 5) {
      pos += 4;
    } else if (wireType === 1) {
      pos += 8;
    }
  }

  return layers;
}

function clipRingToRect(ring, xmin, ymin, xmax, ymax) {
  function clipEdge(pts, isInside, intersect) {
    if (pts.length === 0) return [];
    const out = [];
    let prev = pts[pts.length - 1];
    let prevIn = isInside(prev);
    for (const curr of pts) {
      const currIn = isInside(curr);
      if (currIn) {
        if (!prevIn) out.push(intersect(prev, curr));
        out.push(curr);
      } else if (prevIn) {
        out.push(intersect(prev, curr));
      }
      prev = curr;
      prevIn = currIn;
    }
    return out;
  }

  let pts = ring;
  pts = clipEdge(
    pts,
    p => p[0] >= xmin,
    (a, b) => [xmin, a[1] + ((b[1] - a[1]) * (xmin - a[0])) / (b[0] - a[0])]
  );
  pts = clipEdge(
    pts,
    p => p[0] <= xmax,
    (a, b) => [xmax, a[1] + ((b[1] - a[1]) * (xmax - a[0])) / (b[0] - a[0])]
  );
  pts = clipEdge(
    pts,
    p => p[1] >= ymin,
    (a, b) => [a[0] + ((b[0] - a[0]) * (ymin - a[1])) / (b[1] - a[1]), ymin]
  );
  pts = clipEdge(
    pts,
    p => p[1] <= ymax,
    (a, b) => [a[0] + ((b[0] - a[0]) * (ymax - a[1])) / (b[1] - a[1]), ymax]
  );
  return pts;
}

function ringSignedArea2x(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[(i + 1) % ring.length];
    sum += xi * yj - xj * yi;
  }
  return sum;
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

function inferMunicipalityFromFacilityId(id, facilityById) {
  const f = facilityById.get(id);
  if (f) return f.municipality;
  if (id.includes('enrique-villanueva')) return 'Enrique Villanueva';
  if (id.includes('san-juan')) return 'San Juan';
  if (id.includes('larena')) return 'Larena';
  if (id.includes('lazi')) return 'Lazi';
  if (id.includes('maria')) return 'Maria';
  return 'Siquijor';
}

function classifyFacilityKind(id) {
  if (id.includes('hospital'))
    return {
      kind: 'hospital',
      label: 'Hospital',
      detailUrl: '/services/health/hospitals',
    };
  if (id.startsWith('rhu-'))
    return {
      kind: 'rhu',
      label: 'Rural Health Unit',
      detailUrl: '/services/health/rural-health-units',
    };
  if (id.includes('police'))
    return {
      kind: 'police',
      label: 'Police Station',
      detailUrl: '/services/public-safety/police-stations',
    };
  if (id.startsWith('fire-'))
    return {
      kind: 'fire',
      label: 'Fire Station (BFP)',
      detailUrl: '/services/public-safety/fire-stations',
    };
  if (id.startsWith('airport-'))
    return {
      kind: 'airport',
      label: 'Airport (IQR)',
      detailUrl: '/services/tourism/airport-and-regional-transit',
    };
  return { kind: 'seaport', label: 'Seaport', detailUrl: '/gateways' };
}

function computeMunicipalityViewports() {
  const ww = readJson('data/osm/siquijor_waterways.geojson');
  const edu = readJson('data/osm/siquijor_education_facilities.geojson');
  const byMuni = new Map();

  function addPoint(muniRaw, lon, lat) {
    const muni = String(muniRaw || '')
      .replace(/\s*\(Capital\)\s*$/i, '')
      .trim();
    if (!muni) return;
    const b = byMuni.get(muni) || {
      minLat: Infinity,
      maxLat: -Infinity,
      minLon: Infinity,
      maxLon: -Infinity,
      count: 0,
    };
    if (lat < b.minLat) b.minLat = lat;
    if (lat > b.maxLat) b.maxLat = lat;
    if (lon < b.minLon) b.minLon = lon;
    if (lon > b.maxLon) b.maxLon = lon;
    b.count += 1;
    byMuni.set(muni, b);
  }

  for (const fc of [ww, edu]) {
    for (const f of fc.features) {
      const m = f.properties?.adm3_name;
      if (!m || !f.geometry) continue;
      const g = f.geometry;
      if (g.type === 'Point') addPoint(m, g.coordinates[0], g.coordinates[1]);
      else if (g.type === 'LineString') {
        for (const pt of g.coordinates) addPoint(m, pt[0], pt[1]);
      } else if (g.type === 'Polygon') {
        for (const pt of g.coordinates[0] || []) addPoint(m, pt[0], pt[1]);
      } else if (g.type === 'MultiPolygon') {
        for (const poly of g.coordinates) {
          for (const pt of poly[0] || []) addPoint(m, pt[0], pt[1]);
        }
      }
    }
  }

  return [...byMuni.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([municipality, b]) => ({
      municipality,
      bounds: [
        [Number(b.minLat.toFixed(5)), Number(b.minLon.toFixed(5))],
        [Number(b.maxLat.toFixed(5)), Number(b.maxLon.toFixed(5))],
      ],
      center: [
        Number(((b.minLat + b.maxLat) / 2).toFixed(5)),
        Number(((b.minLon + b.maxLon) / 2).toFixed(5)),
      ],
    }));
}

/**
 * Reads the checked-in Siquijor Project NOAH PMTiles v3 archive, computes
 * exact clipped hazard areas (km² and ha) across all 9 layers at zoom 14,
 * and screens all OSM-mapped public facilities and schools in BetterSiquijor.
 */
export function buildNoahHazards() {
  const manifest = readJson(MANIFEST_FILE);
  const archiveBuf = readFileSync(PMTILES_FILE);
  const archiveSha = createHash('sha256').update(archiveBuf).digest('hex');

  const magic = archiveBuf.subarray(0, 7).toString('ascii');
  const version = archiveBuf[7];
  if (magic !== 'PMTiles' || version !== 3) {
    throw new Error(`Invalid PMTiles header in ${PMTILES_FILE}`);
  }

  const rootDirOffset = Number(archiveBuf.readBigUInt64LE(8));
  const rootDirLen = Number(archiveBuf.readBigUInt64LE(16));
  const jsonMetaOffset = Number(archiveBuf.readBigUInt64LE(24));
  const jsonMetaLen = Number(archiveBuf.readBigUInt64LE(32));
  const tileDataOffset = Number(archiveBuf.readBigUInt64LE(56));
  const minZoom = archiveBuf[100];
  const maxZoom = archiveBuf[101];

  const pmtilesMeta = JSON.parse(
    gunzipSync(
      archiveBuf.subarray(jsonMetaOffset, jsonMetaOffset + jsonMetaLen)
    ).toString('utf8')
  );
  const dirEntries = deserializeDirectory(
    archiveBuf.subarray(rootDirOffset, rootDirOffset + rootDirLen)
  );
  const entryByTileId = new Map(dirEntries.map(e => [e.tileId, e]));

  // Decode all z=14 tiles covering Siquijor
  const bbox = manifest.extractedArchive.bbox;
  const n14 = 1 << 14;
  const x0 = Math.floor(((bbox.minLon + 180) / 360) * n14);
  const x1 = Math.floor(((bbox.maxLon + 180) / 360) * n14);
  const y0 = Math.floor(
    ((1 - Math.asinh(Math.tan((bbox.maxLat * Math.PI) / 180)) / Math.PI) / 2) *
      n14
  );
  const y1 = Math.floor(
    ((1 - Math.asinh(Math.tan((bbox.minLat * Math.PI) / 180)) / Math.PI) / 2) *
      n14
  );

  const z14DecodedCache = new Map();
  const layerAreas = Object.fromEntries(
    ALL_LAYERS.map(id => [
      id,
      { lowKm2: 0, mediumKm2: 0, highKm2: 0, totalKm2: 0, z14TileFeatures: 0 },
    ])
  );

  for (let tx = x0; tx <= x1; tx++) {
    for (let ty = y0; ty <= y1; ty++) {
      const tid = zxyToTileId(14, tx, ty);
      const entry = entryByTileId.get(tid);
      if (!entry) continue;

      const mvt = gunzipSync(
        archiveBuf.subarray(
          tileDataOffset + entry.offset,
          tileDataOffset + entry.offset + entry.length
        )
      );
      const parsed = parseMvtBuffer(mvt);
      z14DecodedCache.set(`${tx},${ty}`, parsed);

      const [lonA, latA] = tilePixelToLonLat(14, tx, ty, 0, 0, 4096);
      const [lonB, latB] = tilePixelToLonLat(14, tx, ty, 4096, 4096, 4096);
      const midLatRad = (((latA + latB) / 2) * Math.PI) / 180;
      const tileWKm = Math.abs(lonB - lonA) * 111.32 * Math.cos(midLatRad);
      const tileHKm = Math.abs(latA - latB) * 110.574;
      const unitAreaKm2 = (tileWKm * tileHKm) / (4096 * 4096);

      for (const [layerId, feats] of Object.entries(parsed)) {
        if (!layerAreas[layerId]) continue;
        layerAreas[layerId].z14TileFeatures += feats.length;

        for (const feat of feats) {
          if (feat.geomType !== 3) continue;
          const level = Number(feat.props.HAZ ?? feat.props.Var ?? 0);
          if (level < 1 || level > 3) continue;

          let featKm2 = 0;
          for (const ring of feat.rings) {
            if (ring.length < 3) continue;
            const sign = ringSignedArea2x(ring) >= 0 ? 1 : -1;
            const clipped = clipRingToRect(
              ring,
              0,
              0,
              feat.extent,
              feat.extent
            );
            if (clipped.length < 3) continue;
            featKm2 +=
              sign * Math.abs(ringSignedArea2x(clipped)) * 0.5 * unitAreaKm2;
          }

          if (level === 1) layerAreas[layerId].lowKm2 += featKm2;
          else if (level === 2) layerAreas[layerId].mediumKm2 += featKm2;
          else if (level === 3) layerAreas[layerId].highKm2 += featKm2;
        }
      }
    }
  }

  const formattedLayers = ALL_LAYERS.map(layerId => {
    const raw = layerAreas[layerId];
    const lowKm2 = Number(Math.max(0, raw.lowKm2).toFixed(2));
    const mediumKm2 = Number(Math.max(0, raw.mediumKm2).toFixed(2));
    const highKm2 = Number(Math.max(0, raw.highKm2).toFixed(2));
    const totalKm2 = Number((lowKm2 + mediumKm2 + highKm2).toFixed(2));
    return {
      layerId,
      attribute: layerId.startsWith('flood_') ? 'Var' : 'HAZ',
      hasSiquijorData: raw.z14TileFeatures > 0,
      z14TileFeatures: raw.z14TileFeatures,
      lowKm2,
      mediumKm2,
      highKm2,
      totalKm2,
      totalHectares: Math.round(totalKm2 * 100),
    };
  });

  function queryCoordinate(lon, lat) {
    const { tx, ty, px, py } = lonLatToTilePixel(14, lon, lat, 4096);
    const parsed = z14DecodedCache.get(`${tx},${ty}`);
    const res = Object.fromEntries(ALL_LAYERS.map(l => [l, 0]));
    if (!parsed) return res;

    for (const layerId of ALL_LAYERS) {
      const feats = parsed[layerId];
      if (!feats) continue;
      let best = 0;
      for (const feat of feats) {
        if (feat.geomType === 3 && pointInRings(px, py, feat.rings)) {
          const val = Number(feat.props.HAZ ?? feat.props.Var ?? 0);
          if (val > best) best = val;
        }
      }
      res[layerId] = best;
    }
    return res;
  }

  // Screen public facilities and schools
  const facilitiesJson = readJson('data/records/facilities.json');
  const facilityOsm = readJson('data/records/facility-osm.json');
  const schoolsJson = readJson('data/derived/schools.json');
  const educationOsm = readJson('data/derived/education-osm.json');

  const facilityById = new Map(facilitiesJson.facilities.map(f => [f.id, f]));
  const screenedSites = [];

  for (const [id, coord] of Object.entries(facilityOsm.byId)) {
    const rec = facilityById.get(id);
    const municipality = inferMunicipalityFromFacilityId(id, facilityById);
    const { kind, label, detailUrl } = classifyFacilityKind(id);
    const hazards = queryCoordinate(coord.lon, coord.lat);
    const maxSeverity = Math.max(...Object.values(hazards));

    screenedSites.push({
      id: `facility:${id}`,
      sourceRecordId: id,
      group: 'facility',
      kind,
      kindLabel: label,
      name: rec?.name || coord.osmName,
      municipality,
      barangay: rec?.barangay || null,
      lat: coord.lat,
      lon: coord.lon,
      osmId: coord.osmId,
      osmUrl: coord.osmUrl,
      googleMapsUrl: coord.googleMapsUrl,
      detailUrl,
      hazards,
      hasMappedHazard: maxSeverity > 0,
      maxSeverity,
    });
  }

  for (const school of schoolsJson.schools) {
    const coord = educationOsm.schoolsById[school.id];
    if (!coord) continue;
    const hazards = queryCoordinate(coord.lon, coord.lat);
    const maxSeverity = Math.max(...Object.values(hazards));

    screenedSites.push({
      id: `school:${school.id}`,
      sourceRecordId: school.id,
      group: 'school',
      kind: 'school',
      kindLabel: `${school.sector} School (${school.levels.join(' / ')})`,
      name: school.name,
      municipality: school.municipality,
      barangay: school.barangay || null,
      lat: coord.lat,
      lon: coord.lon,
      osmId: coord.osmId,
      osmUrl: coord.osmUrl,
      googleMapsUrl: coord.googleMapsUrl,
      detailUrl: `/services/education/find-school?q=${encodeURIComponent(school.name)}`,
      hazards,
      hasMappedHazard: maxSeverity > 0,
      maxSeverity,
    });
  }

  screenedSites.sort(
    (a, b) =>
      b.maxSeverity - a.maxSeverity ||
      a.municipality.localeCompare(b.municipality) ||
      a.name.localeCompare(b.name)
  );

  const municipalityViewports = computeMunicipalityViewports();

  const derived = {
    metadata: {
      datasetId: manifest.datasetId,
      title: manifest.title,
      publisher: manifest.publisher,
      originalPublisher: manifest.originalPublisher,
      datasetUrl:
        manifest.datasetUrl || 'https://data.bettergov.ph/datasets/22',
      datasetCardUrl: manifest.datasetCardUrl,
      license: manifest.license,
      licenseUrl: manifest.licenseUrl,
      extractedAt: manifest.extractedAt,
      pmtilesFile: PMTILES_FILE,
      pmtilesSha256: archiveSha,
      pmtilesBytes: archiveBuf.length,
      sourceArchiveSha256: manifest.sourceArchive.sha256,
      sourceArchiveBytes: manifest.sourceArchive.bytes,
      minZoom,
      maxZoom,
      addressedTiles: dirEntries.length,
      vectorLayerCount: pmtilesMeta.vector_layers.length,
      publicPmtilesDownload: '/data/siquijor-noah-hazards.pmtiles',
      publicSummaryDownload: '/data/noah-hazards-summary.json',
      publicExposureCsvDownload: '/data/noah-facility-exposure.csv',
      siquijorCoverageNote:
        'Project NOAH publishes rain-induced landslide susceptibility (with merged Flow-R debris flow extents) and all four storm surge advisory tiers (SSA 1–4) for Siquijor Province. No flood return-period shapefile (5-year, 25-year, or 100-year) or separate alluvial-fan file was published for Siquijor in the Project NOAH nationwide archive.',
      caveat:
        'Project NOAH hazard maps are regional planning and risk-awareness models derived from 1:10,000 / 1:20,000 topographic and LiDAR/IfSAR elevation data and historical storm simulations (1951–2013). Facility screening tests only the single OpenStreetMap pin coordinate at zoom 14 (~0.6 m vector grid), not full parcel boundaries or building floor elevations. Always follow official PAGASA, MGB, and PDRRMO/MDRRMO advisories.',
    },
    layers: formattedLayers,
    municipalityViewports,
    screeningSummary: {
      totalScreenedSites: screenedSites.length,
      screenedPublicFacilities: screenedSites.filter(
        s => s.group === 'facility'
      ).length,
      screenedSchools: screenedSites.filter(s => s.group === 'school').length,
      sitesInAnyMappedZone: screenedSites.filter(s => s.hasMappedHazard).length,
      facilitiesInAnyMappedZone: screenedSites.filter(
        s => s.group === 'facility' && s.hasMappedHazard
      ).length,
      schoolsInAnyMappedZone: screenedSites.filter(
        s => s.group === 'school' && s.hasMappedHazard
      ).length,
    },
    screenedSites,
  };

  const csvRows = screenedSites.map(s => ({
    site_id: s.sourceRecordId,
    group: s.group,
    kind: s.kind,
    name: s.name,
    municipality: s.municipality,
    barangay: s.barangay || '',
    latitude: s.lat,
    longitude: s.lon,
    osm_id: s.osmId,
    landslide_haz: s.hazards.landslide,
    storm_surge_ssa1_haz: s.hazards.storm_surge_ssa1,
    storm_surge_ssa2_haz: s.hazards.storm_surge_ssa2,
    storm_surge_ssa3_haz: s.hazards.storm_surge_ssa3,
    storm_surge_ssa4_haz: s.hazards.storm_surge_ssa4,
    flood_100yr_var: s.hazards.flood_100yr,
    max_severity: s.maxSeverity,
  }));

  return { derived, csvRows, manifestSha256: manifest.extractedArchive.sha256 };
}

export async function writeNoahHazards() {
  const { derived, csvRows } = buildNoahHazards();
  mkdirSync('data/derived', { recursive: true });
  mkdirSync('public/data', { recursive: true });

  writeFileSync(
    'data/derived/noah-hazards.json',
    JSON.stringify(derived, null, 2) + '\n'
  );
  copyFileSync(PMTILES_FILE, 'public/data/siquijor-noah-hazards.pmtiles');
  writeFileSync(
    'public/data/noah-hazards-summary.json',
    await generatedJson(derived)
  );

  const columns = [
    'site_id',
    'group',
    'kind',
    'name',
    'municipality',
    'barangay',
    'latitude',
    'longitude',
    'osm_id',
    'landslide_haz',
    'storm_surge_ssa1_haz',
    'storm_surge_ssa2_haz',
    'storm_surge_ssa3_haz',
    'storm_surge_ssa4_haz',
    'flood_100yr_var',
    'max_severity',
  ];
  const lines = [columns, ...csvRows.map(row => columns.map(col => row[col]))];
  writeFileSync(
    'public/data/noah-facility-exposure.csv',
    lines.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
  );

  console.log(
    `Project NOAH Siquijor hazards: ${derived.metadata.addressedTiles} MVT tiles, ${derived.screeningSummary.sitesInAnyMappedZone}/${derived.screeningSummary.totalScreenedSites} screened public sites in mapped zones.`
  );
}
