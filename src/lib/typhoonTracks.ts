import typhoonSummary from '../../data/derived/typhoon-tracks.json';
import { haversineKm } from './geo';

export type TyphoonCategory =
  'Unrated' | 'TD' | 'TS' | 'Cat 1' | 'Cat 2' | 'Cat 3' | 'Cat 4' | 'Cat 5';

export type TyphoonProximityTier =
  | 'direct_crossing'
  | 'within_50km'
  | 'within_100km'
  | 'within_150km'
  | 'visayas_broader'
  | 'philippines_other';

export type TyphoonStormRecord = {
  sid: string;
  season: number;
  month: number;
  name: string;
  pagasaName: string | null;
  trackType: string;
  startUtc: string;
  endUtc: string;
  tier: string;
  crossedSiquijor: boolean;
  minDistKm: number;
  minDistCenterKm: number;
  crossedVisayas: boolean;
  minDistVisayasKm: number;
  provinces: string[];
  pointCount: number;
  approach: {
    timeUtc: string;
    lat: number;
    lon: number;
    windKt: number | null;
    windKph: number | null;
    presHpa: number | null;
    cat: string;
  };
  localPeak: {
    maxWindKt: number | null;
    maxWindKph: number | null;
    minPresHpa: number | null;
    cat: string;
  };
  visayasPeak: {
    maxWindKt: number | null;
    maxWindKph: number | null;
    minPresHpa: number | null;
    cat: string;
  };
  lifetimePeak: {
    maxWindKt: number | null;
    maxWindKph: number | null;
    minPresHpa: number | null;
    cat: string;
    windSource: string;
  };
};
export type LandmarkStormMeta =
  (typeof typhoonSummary.curated.landmarks)[number];
export type AtlasPosterMeta =
  (typeof typhoonSummary.curated.atlasPosters)[number];

export type RawTrackTuple = [
  lat: number,
  lon: number,
  windKt: number | null,
  presHpa: number | null,
  timeUtc: string,
  distKm: number,
  inCorridor: 0 | 1,
  nature: string | null,
];

export type TrackPoint = {
  lat: number;
  lon: number;
  windKt: number | null;
  windKph: number | null;
  presHpa: number | null;
  timeUtc: string;
  distKm: number;
  inCorridor: boolean;
  nature: string | null;
  cat: TyphoonCategory;
};

export type TyphoonPointsPayload = {
  schema: string[];
  stormCount: number;
  pointCount: number;
  pointsBySid: Record<string, RawTrackTuple[]>;
};

export const SIQUIJOR_CENTER = {
  lat: typhoonSummary.metadata.siquijorCenter.lat,
  lon: typhoonSummary.metadata.siquijorCenter.lon,
} as const;

export const SIQUIJOR_TOWNS = [
  { name: 'Siquijor', lat: 9.214, lon: 123.515 },
  { name: 'Larena', lat: 9.248, lon: 123.591 },
  { name: 'Enrique Villanueva', lat: 9.277, lon: 123.646 },
  { name: 'Maria', lat: 9.193, lon: 123.658 },
  { name: 'Lazi', lat: 9.127, lon: 123.635 },
  { name: 'San Juan', lat: 9.15, lon: 123.51 },
] as const;

export const CATEGORY_ORDER: TyphoonCategory[] = [
  'Unrated',
  'TD',
  'TS',
  'Cat 1',
  'Cat 2',
  'Cat 3',
  'Cat 4',
  'Cat 5',
];

export const CATEGORY_RANK: Record<TyphoonCategory, number> = {
  Unrated: 0,
  TD: 1,
  TS: 2,
  'Cat 1': 3,
  'Cat 2': 4,
  'Cat 3': 5,
  'Cat 4': 6,
  'Cat 5': 7,
};

export const CATEGORY_STYLE: Record<
  TyphoonCategory,
  {
    color: string;
    weight: number;
    opacity: number;
    labelEn: string;
    labelCeb: string;
    rangeKt: string;
    badgeClass: string;
  }
> = {
  Unrated: {
    color: '#64748b',
    weight: 1.4,
    opacity: 0.45,
    labelEn: 'Pre-1945 (Unrated)',
    labelCeb: 'Pre-1945 (Walay sukod)',
    rangeKt: 'No wind data',
    badgeClass: 'bg-slate-100 text-slate-700 border-gray-300',
  },
  TD: {
    color: '#38bdf8',
    weight: 1.6,
    opacity: 0.55,
    labelEn: 'Tropical Depression',
    labelCeb: 'Tropical Depression (TD)',
    rangeKt: '< 34 kt',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-200',
  },
  TS: {
    color: '#2dd4bf',
    weight: 1.9,
    opacity: 0.68,
    labelEn: 'Tropical Storm',
    labelCeb: 'Tropical Storm (TS)',
    rangeKt: '34–63 kt',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  'Cat 1': {
    color: '#fde047',
    weight: 2.2,
    opacity: 0.82,
    labelEn: 'Category 1 Typhoon',
    labelCeb: 'Category 1 nga Bagyo',
    rangeKt: '64–82 kt',
    badgeClass: 'bg-yellow-100 text-yellow-950 border-amber-300',
  },
  'Cat 2': {
    color: '#fb923c',
    weight: 2.5,
    opacity: 0.86,
    labelEn: 'Category 2 Typhoon',
    labelCeb: 'Category 2 nga Bagyo',
    rangeKt: '83–95 kt',
    badgeClass: 'bg-orange-100 text-orange-900 border-amber-300',
  },
  'Cat 3': {
    color: '#f87171',
    weight: 2.8,
    opacity: 0.9,
    labelEn: 'Category 3 Major',
    labelCeb: 'Category 3 (Kusog)',
    rangeKt: '96–112 kt',
    badgeClass: 'bg-red-100 text-red-900 border-red-300',
  },
  'Cat 4': {
    color: '#f43f5e',
    weight: 3.1,
    opacity: 0.94,
    labelEn: 'Category 4 Major',
    labelCeb: 'Category 4 (Kusog kaayo)',
    rangeKt: '113–136 kt',
    badgeClass: 'bg-rose-100 text-rose-900 border-red-300',
  },
  'Cat 5': {
    color: '#e879f9',
    weight: 3.5,
    opacity: 0.98,
    labelEn: 'Category 5 Super Typhoon',
    labelCeb: 'Category 5 Super Typhoon',
    rangeKt: '≥ 137 kt',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300',
  },
};

export function windKtToCategory(windKt: number | null): TyphoonCategory {
  if (windKt === null || !Number.isFinite(windKt)) return 'Unrated';
  if (windKt < 34) return 'TD';
  if (windKt < 64) return 'TS';
  if (windKt < 83) return 'Cat 1';
  if (windKt < 96) return 'Cat 2';
  if (windKt < 113) return 'Cat 3';
  if (windKt < 137) return 'Cat 4';
  return 'Cat 5';
}

export function ktToKph(windKt: number | null): number | null {
  if (windKt === null || !Number.isFinite(windKt)) return null;
  return Math.round(windKt * 1.852 * 10) / 10;
}

export function formatStormName(
  storm: Pick<TyphoonStormRecord, 'season' | 'name' | 'pagasaName'>,
  includeSeason = true
): string {
  const baseName =
    storm.name === 'UNNAMED'
      ? storm.pagasaName
        ? `Unnamed (${storm.pagasaName})`
        : 'Unnamed'
      : storm.pagasaName
        ? `${toTitleCase(storm.name)} (${storm.pagasaName})`
        : toTitleCase(storm.name);
  return includeSeason ? `${storm.season} ${baseName}` : baseName;
}

export function toTitleCase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/(^|[\s:-])([a-z])/g, (_, sep: string, ch: string) => {
      return sep + ch.toUpperCase();
    });
}

/**
 * Formats an IBTrACS UTC timestamp ("YYYY-MM-DD HH:MM" or "YYYY-MM-DD HH:MM:SS")
 * into Philippine Standard Time (UTC+8) and clean date strings.
 */
export function formatPhtTimestamp(utcStr: string): string {
  const iso =
    utcStr.length === 16
      ? utcStr.replace(' ', 'T') + ':00Z'
      : utcStr.replace(' ', 'T') + 'Z';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return utcStr;
  const pht = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const y = pht.getUTCFullYear();
  const m = String(pht.getUTCMonth() + 1).padStart(2, '0');
  const d = String(pht.getUTCDate()).padStart(2, '0');
  const hh = String(pht.getUTCHours()).padStart(2, '0');
  const mm = String(pht.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm} PHT`;
}

export function formatShortDate(utcStr: string, bisaya: boolean): string {
  const [y, m, d] = utcStr.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return utcStr.slice(0, 10);
  const en = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const ceb = [
    'Ene',
    'Peb',
    'Mar',
    'Abr',
    'May',
    'Hun',
    'Hul',
    'Ago',
    'Sep',
    'Okt',
    'Nob',
    'Dis',
  ];
  return `${d} ${(bisaya ? ceb : en)[m - 1]} ${y}`;
}

export function formatProximityLabel(
  storm: Pick<TyphoonStormRecord, 'crossedSiquijor' | 'minDistKm'>,
  bisaya: boolean
): string {
  if (storm.crossedSiquijor || storm.minDistKm === 0) {
    return bisaya ? '0 km · Direktang miigo' : '0 km · Direct crossing';
  }
  const rounded =
    storm.minDistKm < 10
      ? storm.minDistKm.toFixed(1)
      : String(Math.round(storm.minDistKm));
  return bisaya
    ? `${rounded} km gikan Siquijor`
    : `${rounded} km from Siquijor`;
}

export function decodeTrackTuples(tuples: RawTrackTuple[]): TrackPoint[] {
  return tuples.map(
    ([lat, lon, windKt, presHpa, timeUtc, distKm, inCorridor, nature]) => ({
      lat,
      lon,
      windKt,
      windKph: ktToKph(windKt),
      presHpa,
      timeUtc,
      distKm,
      inCorridor: inCorridor === 1,
      nature,
      cat: windKtToCategory(windKt),
    })
  );
}

let cachedPointsPromise: Promise<TyphoonPointsPayload> | null = null;

/**
 * Lazily fetches and caches the lossless compact track-fix archive
 * (`/data/typhoon-tracks-points.json`, 33,236 fixes across 519 storms, ~378 KB gzip).
 */
export function loadTyphoonPoints(): Promise<TyphoonPointsPayload> {
  if (!cachedPointsPromise) {
    cachedPointsPromise = fetch('/data/typhoon-tracks-points.json').then(
      res => {
        if (!res.ok) {
          cachedPointsPromise = null;
          throw new Error(`HTTP ${res.status} loading typhoon track fixes`);
        }
        return res.json() as Promise<TyphoonPointsPayload>;
      }
    );
  }
  return cachedPointsPromise;
}

export type PhilippinesPointTuple = [
  lat: number,
  lon: number,
  windKt: number | null,
  presHpa: number | null,
  hoursFromStart: number,
];

export type PhilippinesStormTuple = [
  sid: string,
  season: number,
  month: number,
  name: string,
  pagasaName: string | null,
  trackType: string,
  startUtc: string,
  endUtc: string,
  minDistSiquijorKm: number,
  approachLat: number,
  approachLon: number,
  approachTimeUtc: string,
  approachWindKt: number | null,
  approachPresHpa: number | null,
  peakWindKt: number | null,
  peakPresHpa: number | null,
  windSource: string,
  inVisayasCorridor: 0 | 1,
  points: PhilippinesPointTuple[],
];

export type PhilippinesTyphoonsPayload = {
  metadata: {
    stormCount: number;
    visayasCorridorCount: number;
    pointCount: number;
  };
  storms: PhilippinesStormTuple[];
};

export type DecodedPhilippinesTyphoons = {
  storms: TyphoonStormRecord[];
  stormBySid: Map<string, TyphoonStormRecord>;
  pointsBySid: Record<string, RawTrackTuple[]>;
  pointCount: number;
};

function addHoursUtc(startUtc: string, hours: number): string {
  const iso =
    startUtc.length === 16
      ? startUtc.replace(' ', 'T') + ':00Z'
      : startUtc.replace(' ', 'T') + 'Z';
  const baseMs = Date.parse(iso);
  if (Number.isNaN(baseMs)) return startUtc;
  const d = new Date(baseMs + hours * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

let cachedPhilippinesPromise: Promise<DecodedPhilippinesTyphoons> | null = null;

/**
 * Lazily fetches and decodes all 2,478 Philippines-area historical cyclones
 * (147,173 full genesis-to-dissipation Western North Pacific fixes, 1884–2026)
 * from `/data/typhoon-tracks-philippines.json` (~1.05 MB gzip).
 */
export function loadPhilippinesTyphoons(): Promise<DecodedPhilippinesTyphoons> {
  if (!cachedPhilippinesPromise) {
    cachedPhilippinesPromise = fetch('/data/typhoon-tracks-philippines.json')
      .then(res => {
        if (!res.ok) {
          cachedPhilippinesPromise = null;
          throw new Error(
            `HTTP ${res.status} loading Philippines historical typhoon tracks`
          );
        }
        return res.json() as Promise<PhilippinesTyphoonsPayload>;
      })
      .then(payload => {
        const visayasBySid = new Map(
          typhoonSummary.storms.map(s => [s.sid, s])
        );
        const storms: TyphoonStormRecord[] = [];
        const stormBySid = new Map<string, TyphoonStormRecord>();
        const pointsBySid: Record<string, RawTrackTuple[]> = {};

        for (const row of payload.storms) {
          const [
            sid,
            season,
            month,
            name,
            pagasaName,
            trackType,
            startUtc,
            endUtc,
            minDistKm,
            approachLat,
            approachLon,
            approachTimeUtc,
            approachWindKt,
            approachPresHpa,
            peakWindKt,
            peakPresHpa,
            windSource,
            inVisayas,
            rawPts,
          ] = row;

          const decodedPts: RawTrackTuple[] = rawPts.map(
            ([lat, lon, windKt, presHpa, dtHours]) => {
              const distKm =
                Math.round(
                  haversineKm(
                    lat,
                    lon,
                    SIQUIJOR_CENTER.lat,
                    SIQUIJOR_CENTER.lon
                  ) * 10
                ) / 10;
              return [
                lat,
                lon,
                windKt,
                presHpa,
                addHoursUtc(startUtc, dtHours),
                distKm,
                inVisayas,
                null,
              ];
            }
          );
          pointsBySid[sid] = decodedPts;

          const existing = visayasBySid.get(sid);
          if (existing) {
            storms.push(existing);
            stormBySid.set(sid, existing);
            continue;
          }

          const lifeCat = windKtToCategory(peakWindKt);
          const approachCat = windKtToCategory(approachWindKt);
          const rec: TyphoonStormRecord = {
            sid,
            season,
            month,
            name,
            pagasaName: pagasaName ?? null,
            trackType,
            startUtc: `${startUtc}:00`,
            endUtc: `${endUtc}:00`,
            tier: 'philippines_other',
            crossedSiquijor: false,
            minDistKm,
            minDistCenterKm: minDistKm,
            crossedVisayas: false,
            minDistVisayasKm: minDistKm,
            provinces: [],
            pointCount: decodedPts.length,
            approach: {
              timeUtc: `${approachTimeUtc}:00`,
              lat: approachLat,
              lon: approachLon,
              windKt: approachWindKt,
              windKph: ktToKph(approachWindKt),
              presHpa: approachPresHpa,
              cat: approachCat,
            },
            localPeak: {
              maxWindKt: null,
              maxWindKph: null,
              minPresHpa: null,
              cat: 'Unrated',
            },
            visayasPeak: {
              maxWindKt: null,
              maxWindKph: null,
              minPresHpa: null,
              cat: 'Unrated',
            },
            lifetimePeak: {
              maxWindKt: peakWindKt,
              maxWindKph: ktToKph(peakWindKt),
              minPresHpa: peakPresHpa,
              cat: lifeCat,
              windSource,
            },
          };
          storms.push(rec);
          stormBySid.set(sid, rec);
        }

        return {
          storms,
          stormBySid,
          pointsBySid,
          pointCount: payload.metadata.pointCount,
        };
      });
  }
  return cachedPhilippinesPromise;
}

/**
 * Distance squared from point (px, py) to segment (ax, ay)-(bx, by) in degrees.
 */
function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const rx = px - ax;
    const ry = py - ay;
    return rx * rx + ry * ry;
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const rx = px - projX;
  const ry = py - projY;
  return rx * rx + ry * ry;
}

/**
 * Finds the nearest cyclone track to a clicked map coordinate, preferring stronger
 * storms when multiple dense tracks overlap within tolerance.
 */
export function findNearestStormAtLatLng(
  clickLat: number,
  clickLon: number,
  storms: TyphoonStormRecord[],
  pointsBySid: Record<string, RawTrackTuple[]>,
  toleranceDeg: number
): TyphoonStormRecord | null {
  const maxSq = toleranceDeg * toleranceDeg;
  let bestStorm: TyphoonStormRecord | null = null;
  let bestScore = Infinity;

  for (const storm of storms) {
    const pts = pointsBySid[storm.sid];
    if (!pts || pts.length < 2) continue;
    let minSq = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.abs(b[1] - a[1]) > 10) continue;
      const dSq = pointToSegmentDistSq(
        clickLon,
        clickLat,
        a[1],
        a[0],
        b[1],
        b[0]
      );
      if (dSq < minSq) minSq = dSq;
    }
    if (minSq <= maxSq) {
      // Slight tie-breaker favoring stronger / closer storms when tracks overlap
      const rank =
        CATEGORY_RANK[storm.lifetimePeak.cat as TyphoonCategory] ?? 0;
      const score = minSq * (1 - rank * 0.03);
      if (score < bestScore) {
        bestScore = score;
        bestStorm = storm;
      }
    }
  }
  return bestStorm;
}

/**
 * Generates an approximate geodesic circle around a center point for Leaflet
 * proximity rings (25, 50, 100, 150 km).
 */
export function buildGeodesicRingLatLngs(
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  steps = 96
): [number, number][] {
  const latRad = (centerLat * Math.PI) / 180;
  const kmPerDegLat = 111.32;
  const kmPerDegLon = 111.32 * Math.cos(latRad);
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = (2 * Math.PI * i) / steps;
    const lat = centerLat + (radiusKm * Math.sin(theta)) / kmPerDegLat;
    const lon = centerLon + (radiusKm * Math.cos(theta)) / kmPerDegLon;
    pts.push([lat, lon]);
  }
  return pts;
}

export function formatBytesCompact(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function windSourceLabel(src: string, bisaya: boolean): string {
  switch (src) {
    case 'USA_JTWC_1min':
      return bisaya
        ? 'JTWC 1-min sustained wind (USA_WIND)'
        : 'JTWC 1-min sustained (USA_WIND)';
    case 'WMO_10min_est1min':
      return bisaya
        ? 'WMO 10-min nga gi-scale ×1.136 ngadto sa 1-min'
        : 'WMO 10-min scaled ×1.136 to 1-min';
    case 'JMA_10min_est1min':
      return bisaya
        ? 'JMA Tokyo 10-min nga gi-scale ×1.136 ngadto sa 1-min'
        : 'JMA Tokyo 10-min scaled ×1.136 to 1-min';
    case 'HKO_10min_est1min':
      return bisaya
        ? 'HKO 10-min nga gi-scale ×1.136 ngadto sa 1-min'
        : 'HKO 10-min scaled ×1.136 to 1-min';
    case 'CMA_2min_est1min':
      return bisaya
        ? 'CMA 2-min nga gi-scale ×1.05 ngadto sa 1-min'
        : 'CMA 2-min scaled ×1.05 to 1-min';
    case 'none_pre_instrumental':
      return bisaya
        ? 'Arkibo sa pre-1945 (walay sukdanan sa hangin)'
        : 'Pre-1945 archival log (no instrumental wind)';
    default:
      return bisaya
        ? 'Walay natala nga sukdanan sa hangin'
        : 'No standardized wind speed recorded';
  }
}

export { typhoonSummary };
