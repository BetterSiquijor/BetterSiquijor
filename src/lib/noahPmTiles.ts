import L from 'leaflet';

export type NoahLayerId =
  | 'landslide'
  | 'debris_flow'
  | 'storm_surge_ssa1'
  | 'storm_surge_ssa2'
  | 'storm_surge_ssa3'
  | 'storm_surge_ssa4'
  | 'flood_5yr'
  | 'flood_25yr'
  | 'flood_100yr';

export type NoahSeverity = 1 | 2 | 3;

export type NoahPointReport = Record<NoahLayerId, 0 | NoahSeverity>;

export type NoahColorRamp = Record<NoahSeverity, string>;

export const NOAH_PALETTES: Record<
  'landslide' | 'storm_surge' | 'flood',
  NoahColorRamp
> = {
  landslide: {
    1: '#eab308', // Low — golden amber
    2: '#ea580c', // Medium — vivid orange
    3: '#b91c1c', // High — deep crimson (no-dwelling zone)
  },
  storm_surge: {
    1: '#14b8a6', // Low — coastal teal
    2: '#0284c7', // Medium — ocean blue
    3: '#4f46e5', // High — deep indigo-violet (>1.5 m surge)
  },
  flood: {
    1: '#93c5fd', // Low — 0 to 0.5 m
    2: '#3b82f6', // Medium — >0.5 to 1.5 m
    3: '#1d4ed8', // High — >1.5 m
  },
};

export const ALL_NOAH_LAYER_IDS: NoahLayerId[] = [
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

export function paletteForLayer(layerId: NoahLayerId): NoahColorRamp {
  if (layerId.startsWith('storm_surge_')) return NOAH_PALETTES.storm_surge;
  if (layerId.startsWith('flood_')) return NOAH_PALETTES.flood;
  return NOAH_PALETTES.landslide;
}

export type NoahPolygonFeature = {
  level: NoahSeverity;
  extent: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  /** Interleaved [x0, y0, x1, y1, ...] rings in MVT tile coordinates */
  rings: Int16Array[];
};

export type DecodedNoahTile = Partial<
  Record<NoahLayerId, NoahPolygonFeature[]>
>;

type DirEntry = {
  tileId: number;
  offset: number;
  length: number;
  runLength: number;
};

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
    if ((b & 0x80) === 0) {
      return { value: result, pos: p };
    }
    shift += 7;
  }
  throw new Error('Truncated varint in PMTiles/MVT stream');
}

function zigzagDecode(n: number): number {
  return (n >>> 1) ^ -(n & 1);
}

function rotateHilbert(
  n: number,
  x: number,
  y: number,
  rx: number,
  ry: number
): [number, number] {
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

export function zxyToTileId(z: number, x: number, y: number): number {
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

function readUint64LE(view: DataView, byteOffset: number): number {
  const lo = view.getUint32(byteOffset, true);
  const hi = view.getUint32(byteOffset + 4, true);
  return hi * 2 ** 32 + lo;
}

async function gunzipBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser does not support gzip DecompressionStream');
  }
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const stream = new Blob([copy])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'));
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

async function deserializeDirectory(
  compressed: Uint8Array
): Promise<DirEntry[]> {
  const buf = await gunzipBytes(compressed);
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

const textDecoder = new TextDecoder();

function decodeMvtTile(mvtBuf: Uint8Array): DecodedNoahTile {
  const decoded: DecodedNoahTile = {};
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
        const rawFeatures: Uint8Array[] = [];
        const keys: string[] = [];
        const values: (number | string | boolean | null)[] = [];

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
              layerName = textDecoder.decode(chunk);
            } else if (sfn === 2) {
              rawFeatures.push(chunk);
            } else if (sfn === 3) {
              keys.push(textDecoder.decode(chunk));
            } else if (sfn === 4) {
              let vp = 0;
              let val: number | string | boolean | null = null;
              const dv = new DataView(
                chunk.buffer,
                chunk.byteOffset,
                chunk.byteLength
              );
              while (vp < chunk.length) {
                const vtagRes = readVarint(chunk, vp);
                vp = vtagRes.pos;
                const vfn = vtagRes.value >>> 3;
                const vwt = vtagRes.value & 7;
                if (vwt === 2) {
                  const vlRes = readVarint(chunk, vp);
                  vp = vlRes.pos;
                  val = textDecoder.decode(
                    chunk.subarray(vp, vp + vlRes.value)
                  );
                  vp += vlRes.value;
                } else if (vwt === 5) {
                  val = dv.getFloat32(vp, true);
                  vp += 4;
                } else if (vwt === 1) {
                  val = dv.getFloat64(vp, true);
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

        const features: NoahPolygonFeature[] = [];
        for (const rf of rawFeatures) {
          let fp = 0;
          let geomType = 0;
          const tags: number[] = [];
          let geomStart = 0;
          let geomEnd = 0;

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
                geomStart = fp;
                geomEnd = endp;
                fp = endp;
              } else {
                fp = endp;
              }
            } else if (fwt === 5) {
              fp += 4;
            } else if (fwt === 1) {
              fp += 8;
            }
          }

          if (geomType !== 3 || geomEnd <= geomStart) continue;

          let rawLevel = 0;
          for (let i = 0; i < tags.length; i += 2) {
            const k = keys[tags[i]];
            if (k === 'HAZ' || k === 'Var') {
              rawLevel = Number(values[tags[i + 1]] ?? 0);
            }
          }
          if (rawLevel !== 1 && rawLevel !== 2 && rawLevel !== 3) continue;

          const rings: Int16Array[] = [];
          let curr: number[] = [];
          let cx = 0;
          let cy = 0;
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          let gp = geomStart;

          while (gp < geomEnd) {
            const cmdRes = readVarint(rf, gp);
            gp = cmdRes.pos;
            const cmd = cmdRes.value & 7;
            const cnt = cmdRes.value >>> 3;
            if (cmd === 1) {
              if (curr.length >= 6) rings.push(Int16Array.from(curr));
              curr = [];
              for (let k = 0; k < cnt; k++) {
                const dx = readVarint(rf, gp);
                gp = dx.pos;
                const dy = readVarint(rf, gp);
                gp = dy.pos;
                cx += zigzagDecode(dx.value);
                cy += zigzagDecode(dy.value);
                curr.push(cx, cy);
                if (cx < minX) minX = cx;
                if (cx > maxX) maxX = cx;
                if (cy < minY) minY = cy;
                if (cy > maxY) maxY = cy;
              }
            } else if (cmd === 2) {
              for (let k = 0; k < cnt; k++) {
                const dx = readVarint(rf, gp);
                gp = dx.pos;
                const dy = readVarint(rf, gp);
                gp = dy.pos;
                cx += zigzagDecode(dx.value);
                cy += zigzagDecode(dy.value);
                curr.push(cx, cy);
                if (cx < minX) minX = cx;
                if (cx > maxX) maxX = cx;
                if (cy < minY) minY = cy;
                if (cy > maxY) maxY = cy;
              }
            } else if (cmd === 7) {
              if (curr.length >= 6) rings.push(Int16Array.from(curr));
              curr = [];
            }
          }
          if (curr.length >= 6) rings.push(Int16Array.from(curr));
          if (rings.length === 0) continue;

          features.push({
            level: rawLevel,
            extent,
            minX,
            minY,
            maxX,
            maxY,
            rings,
          });
        }

        if (features.length > 0) {
          decoded[layerName as NoahLayerId] = features;
        }
      }
    } else if (wireType === 0) {
      pos = readVarint(mvtBuf, pos).pos;
    } else if (wireType === 5) {
      pos += 4;
    } else if (wireType === 1) {
      pos += 8;
    }
  }

  return decoded;
}

function pointInPolygonFeature(
  px: number,
  py: number,
  feat: NoahPolygonFeature
): boolean {
  if (px < feat.minX || px > feat.maxX || py < feat.minY || py > feat.maxY) {
    return false;
  }
  let inside = false;
  for (const ring of feat.rings) {
    const nPts = ring.length >>> 1;
    if (nPts < 3) continue;
    let j = nPts - 1;
    for (let i = 0; i < nPts; i++) {
      const xi = ring[i * 2];
      const yi = ring[i * 2 + 1];
      const xj = ring[j * 2];
      const yj = ring[j * 2 + 1];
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

function lonLatToTilePixel(
  z: number,
  lon: number,
  lat: number,
  extent = 4096
): { tx: number; ty: number; px: number; py: number } {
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

/**
 * Cloud-optimized PMTiles v3 client using HTTP Range requests (with automatic
 * full-buffer fallback) and in-memory MVT decoding + point-in-polygon queries.
 */
export class NoahPmTilesArchive {
  private readonly url: string;
  private initPromise: Promise<void> | null = null;
  private fullBuffer: Uint8Array | null = null;
  private tileDataOffset = 0;
  public minZoom = 0;
  public maxZoom = 14;
  private entries: DirEntry[] = [];
  private decodedTileCache = new Map<number, Promise<DecodedNoahTile | null>>();

  constructor(url = '/data/siquijor-noah-hazards.pmtiles') {
    this.url = url;
  }

  async init(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.loadHeaderAndDirectory().catch(err => {
        this.initPromise = null;
        throw err;
      });
    }
    return this.initPromise;
  }

  private async fetchRange(start: number, length: number): Promise<Uint8Array> {
    if (this.fullBuffer) {
      return this.fullBuffer.subarray(start, start + length);
    }
    const end = start + length - 1;
    const res = await fetch(this.url, {
      headers: { Range: `bytes=${start}-${end}` },
    });
    if (!res.ok) {
      throw new Error(`PMTiles fetch failed (${res.status})`);
    }
    const ab = await res.arrayBuffer();
    const bytes = new Uint8Array(ab);
    if (res.status === 200 && start === 0 && bytes.byteLength > length) {
      this.fullBuffer = bytes;
      return bytes.subarray(start, start + length);
    }
    return bytes;
  }

  private async loadHeaderAndDirectory(): Promise<void> {
    const initialChunk = await this.fetchRange(0, 16384);
    if (initialChunk.byteLength < 127) {
      throw new Error('Invalid PMTiles header length');
    }
    const magic = textDecoder.decode(initialChunk.subarray(0, 7));
    const version = initialChunk[7];
    if (magic !== 'PMTiles' || version !== 3) {
      throw new Error(`Unsupported PMTiles archive: ${magic} v${version}`);
    }

    const view = new DataView(
      initialChunk.buffer,
      initialChunk.byteOffset,
      127
    );
    const rootDirOffset = readUint64LE(view, 8);
    const rootDirLen = readUint64LE(view, 16);
    this.tileDataOffset = readUint64LE(view, 56);
    this.minZoom = initialChunk[100];
    this.maxZoom = initialChunk[101];

    let dirCompressed: Uint8Array;
    if (rootDirOffset + rootDirLen <= initialChunk.byteLength) {
      dirCompressed = initialChunk.subarray(
        rootDirOffset,
        rootDirOffset + rootDirLen
      );
    } else {
      dirCompressed = await this.fetchRange(rootDirOffset, rootDirLen);
    }

    this.entries = await deserializeDirectory(dirCompressed);
  }

  private lookupEntry(tileId: number): DirEntry | null {
    let lo = 0;
    let hi = this.entries.length - 1;
    let idx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.entries[mid].tileId <= tileId) {
        idx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (idx < 0) return null;
    const e = this.entries[idx];
    if (e.runLength > 0 && tileId < e.tileId + e.runLength) {
      return e;
    }
    return null;
  }

  async getDecodedTile(
    z: number,
    x: number,
    y: number
  ): Promise<DecodedNoahTile | null> {
    await this.init();
    if (z < this.minZoom || z > this.maxZoom) return null;
    const tileId = zxyToTileId(z, x, y);
    const cached = this.decodedTileCache.get(tileId);
    if (cached) return cached;

    const entry = this.lookupEntry(tileId);
    if (!entry) return null;

    const promise = (async () => {
      const compressed = await this.fetchRange(
        this.tileDataOffset + entry.offset,
        entry.length
      );
      const mvt = await gunzipBytes(compressed);
      return decodeMvtTile(mvt);
    })();

    this.decodedTileCache.set(tileId, promise);
    promise.catch(() => {
      this.decodedTileCache.delete(tileId);
    });
    return promise;
  }

  /**
   * Evaluates all 9 Project NOAH hazard layers at an exact geographic point
   * using the highest-resolution (zoom 14) vector polygons.
   */
  async queryPoint(lat: number, lon: number): Promise<NoahPointReport> {
    await this.init();
    const empty = Object.fromEntries(
      ALL_NOAH_LAYER_IDS.map(id => [id, 0])
    ) as NoahPointReport;

    const { tx, ty, px, py } = lonLatToTilePixel(this.maxZoom, lon, lat, 4096);
    const tile = await this.getDecodedTile(this.maxZoom, tx, ty);
    if (!tile) return empty;

    const report = { ...empty };
    for (const layerId of ALL_NOAH_LAYER_IDS) {
      const feats = tile[layerId];
      if (!feats) continue;
      let best: 0 | NoahSeverity = 0;
      for (const feat of feats) {
        if (feat.level > best && pointInPolygonFeature(px, py, feat)) {
          best = feat.level;
        }
      }
      report[layerId] = best;
    }
    return report;
  }
}

let sharedArchive: NoahPmTilesArchive | null = null;

export function getSharedNoahArchive(): NoahPmTilesArchive {
  if (!sharedArchive) {
    sharedArchive = new NoahPmTilesArchive(
      '/data/siquijor-noah-hazards.pmtiles'
    );
  }
  return sharedArchive;
}

export type NoahRenderStyleLayer = {
  layerId: NoahLayerId;
  colors?: NoahColorRamp;
};

export type NoahCanvasRenderConfig = {
  layers: NoahRenderStyleLayer[];
  enabledSeverities: Record<NoahSeverity, boolean>;
  opacity: number;
};

type ActiveCanvasRecord = {
  canvas: HTMLCanvasElement;
  coords: L.Coords;
  sourceZ: number;
  sourceX: number;
  sourceY: number;
  overzoomShift: number;
  subX: number;
  subY: number;
  decoded: DecodedNoahTile | null;
};

/**
 * Interactive Leaflet HTML5 Canvas GridLayer that renders vector tiles from
 * Siquijor's Project NOAH PMTiles archive across zooms 0..19 (overzooming
 * smoothly from zoom-14 vector data) and supports instant zero-flicker
 * restyling when switching layers, severities, or opacity.
 */
export const NOAH_HAZARD_PANE = 'noahHazardPane';

export class NoahCanvasGridLayer extends L.GridLayer {
  private readonly archive: NoahPmTilesArchive;
  private config: NoahCanvasRenderConfig;
  private activeCanvases = new Map<string, ActiveCanvasRecord>();

  constructor(
    config: NoahCanvasRenderConfig,
    options?: L.GridLayerOptions,
    archive = getSharedNoahArchive()
  ) {
    super({
      tileSize: 256,
      minZoom: 8,
      maxZoom: 19,
      pane: NOAH_HAZARD_PANE,
      updateWhenZooming: false,
      keepBuffer: 2,
      ...options,
    });
    this.archive = archive;
    this.config = config;

    this.on('tileunload', (e: L.TileEvent) => {
      const key = this.coordKey(e.coords);
      this.activeCanvases.delete(key);
    });
  }

  override onAdd(map: L.Map): this {
    if (!map.getPane(NOAH_HAZARD_PANE)) {
      const pane = map.createPane(NOAH_HAZARD_PANE);
      pane.style.zIndex = '350';
      pane.style.pointerEvents = 'none';
    }
    super.onAdd(map);
    this.setOpacity(this.config.opacity);
    return this;
  }

  private coordKey(coords: L.Coords): string {
    return `${coords.z}:${coords.x}:${coords.y}`;
  }

  setRenderConfig(next: NoahCanvasRenderConfig): void {
    this.config = next;
    this.setOpacity(next.opacity);
    for (const rec of this.activeCanvases.values()) {
      this.paintTileRecord(rec);
    }
  }

  protected createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(256 * dpr);
    canvas.height = Math.round(256 * dpr);
    canvas.style.width = '256px';
    canvas.style.height = '256px';

    const maxNativeZ = 14;
    const overzoomShift = Math.max(0, coords.z - maxNativeZ);
    const sourceZ = Math.min(coords.z, maxNativeZ);
    const sourceX = coords.x >> overzoomShift;
    const sourceY = coords.y >> overzoomShift;
    const mask = (1 << overzoomShift) - 1;
    const subX = coords.x & mask;
    const subY = coords.y & mask;

    const key = this.coordKey(coords);
    const rec: ActiveCanvasRecord = {
      canvas,
      coords,
      sourceZ,
      sourceX,
      sourceY,
      overzoomShift,
      subX,
      subY,
      decoded: null,
    };
    this.activeCanvases.set(key, rec);

    this.archive
      .getDecodedTile(sourceZ, sourceX, sourceY)
      .then(decoded => {
        rec.decoded = decoded;
        if (this.activeCanvases.has(key)) {
          this.paintTileRecord(rec);
        }
        done(undefined, canvas);
      })
      .catch(err => {
        done(err instanceof Error ? err : new Error(String(err)), canvas);
      });

    return canvas;
  }

  private paintTileRecord(rec: ActiveCanvasRecord): void {
    const ctx = rec.canvas.getContext('2d');
    if (!ctx) return;

    const w = rec.canvas.width;
    const h = rec.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!rec.decoded || this.config.layers.length === 0) return;

    const zoomScale = 1 << rec.overzoomShift;
    const offsetXPx = rec.subX * w;
    const offsetYPx = rec.subY * h;

    for (const layerSpec of this.config.layers) {
      const features = rec.decoded[layerSpec.layerId];
      if (!features || features.length === 0) continue;
      const palette = layerSpec.colors || paletteForLayer(layerSpec.layerId);

      // Paint Low (1) -> Medium (2) -> High (3) so higher hazards always sit cleanly on top
      for (const severity of [1, 2, 3] as const) {
        if (!this.config.enabledSeverities[severity]) continue;
        const color = palette[severity];
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.6;

        for (const feat of features) {
          if (feat.level !== severity) continue;
          const scaleX = (w * zoomScale) / feat.extent;
          const scaleY = (h * zoomScale) / feat.extent;

          // Quick viewport culling when overzoomed
          if (
            feat.maxX * scaleX - offsetXPx < -2 ||
            feat.minX * scaleX - offsetXPx > w + 2 ||
            feat.maxY * scaleY - offsetYPx < -2 ||
            feat.minY * scaleY - offsetYPx > h + 2
          ) {
            continue;
          }

          ctx.beginPath();
          for (const ring of feat.rings) {
            if (ring.length < 6) continue;
            ctx.moveTo(
              ring[0] * scaleX - offsetXPx,
              ring[1] * scaleY - offsetYPx
            );
            for (let i = 2; i < ring.length; i += 2) {
              ctx.lineTo(
                ring[i] * scaleX - offsetXPx,
                ring[i + 1] * scaleY - offsetYPx
              );
            }
            ctx.closePath();
          }
          ctx.fill('evenodd');
          ctx.stroke();
        }
      }
    }
  }
}
