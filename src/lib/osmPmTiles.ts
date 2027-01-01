import L from 'leaflet';

/**
 * Lightweight zero-dependency PMTiles v3 + MVT Leaflet Canvas GridLayer for
 * BetterSiquijor's self-contained Siquijor OpenStreetMap vector tiles
 * (BetterGov.ph Dataset 42 extract at `/data/siquijor-osm-vector.pmtiles`).
 *
 * Works offline once cached by the service worker without calling external tile servers.
 */

const PMTILES_URL = '/data/siquijor-osm-vector.pmtiles';

type DirEntry = {
  tileId: number;
  offset: number;
  length: number;
  runLength: number;
};

type DecodedFeature = {
  geomType: number; // 1=Point, 2=LineString, 3=Polygon
  paths: Array<Array<[number, number]>>;
  extent: number;
};

type DecodedTile = Record<string, DecodedFeature[]>;

function readVarint(
  buf: Uint8Array,
  pos: number
): { value: number; pos: number } {
  let result = 0;
  let shift = 0;
  let p = pos;
  while (p < buf.length) {
    const b = buf[p++];
    result += (b & 0x7f) * 2 ** shift;
    if ((b & 0x80) === 0) return { value: result, pos: p };
    shift += 7;
  }
  throw new Error('Truncated varint in PMTiles/MVT');
}

function zigzag(n: number): number {
  return (n >>> 1) ^ -(n & 1);
}

function rotateHilbert(
  n: number,
  x: number,
  y: number,
  rx: number,
  ry: number
): [number, number] {
  if (ry === 0) {
    if (rx === 1) return [n - 1 - y, n - 1 - x];
    return [y, x];
  }
  return [x, y];
}

function zxyToTileId(z: number, x: number, y: number): number {
  if (z === 0) return 0;
  const acc = (4 ** z - 1) / 3;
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

async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new DecompressionStream('gzip');
    const writer = stream.writable.getWriter();
    writer.write(new Uint8Array(bytes));
    writer.close();
    const res = await new Response(stream.readable).arrayBuffer();
    return new Uint8Array(res);
  }
  return bytes;
}

function parseDirectory(buf: Uint8Array): DirEntry[] {
  let pos = 0;
  const nRes = readVarint(buf, pos);
  const n = nRes.value;
  pos = nRes.pos;

  const tileIds = new Array<number>(n);
  let lastId = 0;
  for (let i = 0; i < n; i++) {
    const r = readVarint(buf, pos);
    pos = r.pos;
    lastId += r.value;
    tileIds[i] = lastId;
  }
  const runLengths = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const r = readVarint(buf, pos);
    pos = r.pos;
    runLengths[i] = r.value;
  }
  const lengths = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const r = readVarint(buf, pos);
    pos = r.pos;
    lengths[i] = r.value;
  }
  const offsets = new Array<number>(n);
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

function parseMvt(buf: Uint8Array): DecodedTile {
  const layers: DecodedTile = {};
  let pos = 0;
  while (pos < buf.length) {
    const tag = readVarint(buf, pos);
    pos = tag.pos;
    const fn = tag.value >>> 3;
    const wt = tag.value & 7;
    if (wt === 2) {
      const len = readVarint(buf, pos);
      pos = len.pos;
      const sub = buf.subarray(pos, pos + len.value);
      pos += len.value;
      if (fn !== 3) continue;

      let sp = 0;
      let name = '';
      let extent = 4096;
      const rawFeatures: Uint8Array[] = [];
      while (sp < sub.length) {
        const st = readVarint(sub, sp);
        sp = st.pos;
        const sfn = st.value >>> 3;
        const swt = st.value & 7;
        if (swt === 0) {
          const v = readVarint(sub, sp);
          sp = v.pos;
          if (sfn === 5) extent = v.value;
        } else if (swt === 2) {
          const sl = readVarint(sub, sp);
          sp = sl.pos;
          const chunk = sub.subarray(sp, sp + sl.value);
          sp += sl.value;
          if (sfn === 1) name = new TextDecoder().decode(chunk);
          else if (sfn === 2) rawFeatures.push(chunk);
        } else if (swt === 5) sp += 4;
        else if (swt === 1) sp += 8;
      }

      const decoded: DecodedFeature[] = [];
      for (const rf of rawFeatures) {
        let fp = 0;
        let geomType = 0;
        const cmds: number[] = [];
        while (fp < rf.length) {
          const ft = readVarint(rf, fp);
          fp = ft.pos;
          const ffn = ft.value >>> 3;
          const fwt = ft.value & 7;
          if (fwt === 0) {
            const v = readVarint(rf, fp);
            fp = v.pos;
            if (ffn === 3) geomType = v.value;
          } else if (fwt === 2) {
            const fl = readVarint(rf, fp);
            fp = fl.pos;
            const endp = fp + fl.value;
            if (ffn === 4) {
              while (fp < endp) {
                const gv = readVarint(rf, fp);
                fp = gv.pos;
                cmds.push(gv.value);
              }
            }
            fp = endp;
          } else if (fwt === 5) fp += 4;
          else if (fwt === 1) fp += 8;
        }
        const paths: Array<Array<[number, number]>> = [];
        let curr: Array<[number, number]> = [];
        let cx = 0;
        let cy = 0;
        let gi = 0;
        while (gi < cmds.length) {
          const c = cmds[gi++];
          const op = c & 7;
          const cnt = c >>> 3;
          if (op === 1) {
            if (curr.length) {
              paths.push(curr);
              curr = [];
            }
            for (let k = 0; k < cnt; k++) {
              cx += zigzag(cmds[gi++]);
              cy += zigzag(cmds[gi++]);
              curr.push([cx, cy]);
            }
          } else if (op === 2) {
            for (let k = 0; k < cnt; k++) {
              cx += zigzag(cmds[gi++]);
              cy += zigzag(cmds[gi++]);
              curr.push([cx, cy]);
            }
          } else if (op === 7 && curr.length) {
            paths.push(curr);
            curr = [];
          }
        }
        if (curr.length) paths.push(curr);
        decoded.push({ geomType, paths, extent });
      }
      layers[name] = decoded;
    } else if (wt === 0) pos = readVarint(buf, pos).pos;
    else if (wt === 5) pos += 4;
    else if (wt === 1) pos += 8;
  }
  return layers;
}

type ArchiveHandle = {
  bytes: Uint8Array;
  tileDataOffset: number;
  entries: Map<number, DirEntry>;
  minZoom: number;
  maxZoom: number;
};

let archivePromise: Promise<ArchiveHandle> | null = null;
const tileCache = new Map<string, DecodedTile | null>();

function loadOsmArchive(): Promise<ArchiveHandle> {
  if (!archivePromise) {
    archivePromise = (async () => {
      const res = await fetch(PMTILES_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status} loading OSM PMTiles`);
      const bytes = new Uint8Array(await res.arrayBuffer());
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const readU64 = (off: number) =>
        dv.getUint32(off, true) + dv.getUint32(off + 4, true) * 2 ** 32;
      const rootOff = readU64(8);
      const rootLen = readU64(16);
      const tileDataOffset = readU64(56);
      const minZoom = bytes[100];
      const maxZoom = bytes[101];
      const dirBuf = await gunzip(bytes.subarray(rootOff, rootOff + rootLen));
      const list = parseDirectory(dirBuf);
      return {
        bytes,
        tileDataOffset,
        entries: new Map(list.map(e => [e.tileId, e])),
        minZoom,
        maxZoom,
      };
    })().catch(err => {
      archivePromise = null;
      throw err;
    });
  }
  return archivePromise;
}

async function getDecodedTile(
  z: number,
  x: number,
  y: number
): Promise<DecodedTile | null> {
  const key = `${z}/${x}/${y}`;
  if (tileCache.has(key)) return tileCache.get(key) || null;
  const archive = await loadOsmArchive();
  const entry = archive.entries.get(zxyToTileId(z, x, y));
  if (!entry) {
    tileCache.set(key, null);
    return null;
  }
  const raw = archive.bytes.subarray(
    archive.tileDataOffset + entry.offset,
    archive.tileDataOffset + entry.offset + entry.length
  );
  const mvt = await gunzip(raw);
  const decoded = parseMvt(mvt);
  tileCache.set(key, decoded);
  return decoded;
}

export function createSiquijorOfflineVectorLayer(): L.GridLayer {
  const VectorLayer = L.GridLayer.extend({
    createTile(coords: L.Coords, done: L.DoneCallback) {
      const size = this.getTileSize();
      const canvas = document.createElement('canvas');
      canvas.width = size.x;
      canvas.height = size.y;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        done(undefined, canvas);
        return canvas;
      }

      const dark = document.documentElement.dataset.theme === 'dark';
      ctx.fillStyle = dark ? '#0f172a' : '#eef5f8';
      ctx.fillRect(0, 0, size.x, size.y);

      const maxSourceZoom = 14;
      const minSourceZoom = 7;
      if (coords.z < minSourceZoom) {
        done(undefined, canvas);
        return canvas;
      }

      const srcZ = Math.min(coords.z, maxSourceZoom);
      const scaleFactor = 1 << (coords.z - srcZ);
      const srcX = Math.floor(coords.x / scaleFactor);
      const srcY = Math.floor(coords.y / scaleFactor);
      const offsetX = (coords.x - srcX * scaleFactor) * size.x;
      const offsetY = (coords.y - srcY * scaleFactor) * size.y;

      getDecodedTile(srcZ, srcX, srcY)
        .then(tile => {
          if (!tile) {
            done(undefined, canvas);
            return;
          }

          const drawPolygons = (
            layerName: string,
            fill: string,
            stroke?: string
          ) => {
            const feats = tile[layerName];
            if (!feats?.length) return;
            ctx.fillStyle = fill;
            if (stroke) {
              ctx.strokeStyle = stroke;
              ctx.lineWidth = 0.7;
            }
            for (const f of feats) {
              if (f.geomType !== 3) continue;
              const s = (size.x * scaleFactor) / f.extent;
              ctx.beginPath();
              for (const ring of f.paths) {
                if (ring.length < 3) continue;
                ctx.moveTo(ring[0][0] * s - offsetX, ring[0][1] * s - offsetY);
                for (let i = 1; i < ring.length; i++) {
                  ctx.lineTo(
                    ring[i][0] * s - offsetX,
                    ring[i][1] * s - offsetY
                  );
                }
                ctx.closePath();
              }
              ctx.fill();
              if (stroke) ctx.stroke();
            }
          };

          const drawLines = (
            layerName: string,
            stroke: string,
            width: number
          ) => {
            const feats = tile[layerName];
            if (!feats?.length) return;
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (const f of feats) {
              if (f.geomType !== 2 && f.geomType !== 3) continue;
              const s = (size.x * scaleFactor) / f.extent;
              for (const path of f.paths) {
                if (path.length < 2) continue;
                ctx.moveTo(path[0][0] * s - offsetX, path[0][1] * s - offsetY);
                for (let i = 1; i < path.length; i++) {
                  ctx.lineTo(
                    path[i][0] * s - offsetX,
                    path[i][1] * s - offsetY
                  );
                }
              }
            }
            ctx.stroke();
          };

          const drawPoints = (
            layerName: string,
            fill: string,
            radius: number
          ) => {
            const feats = tile[layerName];
            if (!feats?.length) return;
            ctx.fillStyle = fill;
            for (const f of feats) {
              if (f.geomType !== 1) continue;
              const s = (size.x * scaleFactor) / f.extent;
              for (const path of f.paths) {
                for (const [px, py] of path) {
                  ctx.beginPath();
                  ctx.arc(
                    px * s - offsetX,
                    py * s - offsetY,
                    radius,
                    0,
                    Math.PI * 2
                  );
                  ctx.fill();
                }
              }
            }
          };

          drawLines(
            'waterways',
            dark ? '#38bdf8' : '#38bdf8',
            coords.z >= 13 ? 1.6 : 1.0
          );
          drawPolygons('airports', dark ? '#334155' : '#cbd5e1');
          drawPolygons('sea_ports', dark ? '#1e3a5f' : '#bae6fd');
          drawPolygons(
            'buildings',
            dark ? 'rgba(148,163,184,0.38)' : 'rgba(100,116,139,0.28)',
            dark ? 'rgba(148,163,184,0.5)' : 'rgba(71,85,105,0.35)'
          );
          drawLines(
            'roads',
            dark ? '#e2e8f0' : '#475569',
            coords.z >= 14 ? 1.8 : coords.z >= 12 ? 1.3 : 0.9
          );
          drawPoints('populated_places', dark ? '#fbbf24' : '#0f766e', 2.4);
          drawPoints('health_facilities', '#dc2626', 2.2);
          drawPoints('education_facilities', '#7c3aed', 2.0);
          drawPoints('sea_ports', '#b45309', 2.8);

          done(undefined, canvas);
        })
        .catch(() => {
          done(undefined, canvas);
        });

      return canvas;
    },
  });

  return new (
    VectorLayer as unknown as new (opts: L.GridLayerOptions) => L.GridLayer
  )({
    minZoom: 7,
    maxZoom: 18,
    attribution:
      'Offline Vector Tiles &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> / HOT via <a href="https://data.bettergov.ph/datasets/42" target="_blank" rel="noopener noreferrer">BetterGov.ph Dataset 42</a>',
  });
}
