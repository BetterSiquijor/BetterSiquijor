import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { generatedJson } from './generated-json.mjs';

const STORMS_FILE =
  'data/typhoons/siquijor_visayas_typhoon_storms_1884_2026.json';
const POINTS_FILE =
  'data/typhoons/siquijor_visayas_typhoon_points_1884_2026.json';
const PHILIPPINES_FILE =
  'data/typhoons/philippines_typhoon_tracks_1884_2026.json';
const WITHIN_100_FILE =
  'data/typhoons/siquijor_within_100km_tracks_1884_2026.json';
const GEOJSON_FILE =
  'data/typhoons/siquijor_visayas_typhoon_tracks_1884_2026.geojson';
const CSV_FILE = 'data/typhoons/siquijor_visayas_typhoon_summary_1884_2026.csv';
const MANIFEST_FILE = 'data/typhoons/siquijor_typhoon_manifest.json';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = path =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const MONTHS = [
  { month: 1, key: 'Jan', ceb: 'Ene' },
  { month: 2, key: 'Feb', ceb: 'Peb' },
  { month: 3, key: 'Mar', ceb: 'Mar' },
  { month: 4, key: 'Apr', ceb: 'Abr' },
  { month: 5, key: 'May', ceb: 'May' },
  { month: 6, key: 'Jun', ceb: 'Hun' },
  { month: 7, key: 'Jul', ceb: 'Hul' },
  { month: 8, key: 'Aug', ceb: 'Ago' },
  { month: 9, key: 'Sep', ceb: 'Sep' },
  { month: 10, key: 'Oct', ceb: 'Okt' },
  { month: 11, key: 'Nov', ceb: 'Nob' },
  { month: 12, key: 'Dec', ceb: 'Dis' },
];

export const LANDMARK_STORMS = [
  {
    sid: '1886351N09129',
    shortLabel: '1886 Unnamed (Direct)',
    color: '#94a3b8',
    dashed: true,
    noteEn:
      'Earliest digitized direct crossing of Siquijor Island in the IBTrACS archival log (Dec 1886; pre-instrumental era).',
    noteCeb:
      'Pinakaunang natala nga direktang pagtabok sa Isla sa Siquijor sa arkibo sa IBTrACS (Dis 1886; wala pay instrumento sa hangin).',
  },
  {
    sid: '1955329N10129',
    shortLabel: '1955 Patsy',
    color: '#facc15',
    dashed: false,
    noteEn:
      'Passed 15 km from Siquijor at tropical storm strength (50 kt) before intensifying into a Category 4 typhoon (130 kt).',
    noteCeb:
      'Miagi og 15 km gikan sa Siquijor isip tropical storm (50 kt) sa wala pa nahimong Category 4 nga bagyo (130 kt).',
  },
  {
    sid: '1969105N06148',
    shortLabel: '1969 Susan (Atring)',
    color: '#f472b6',
    dashed: false,
    noteEn:
      'Direct crossing of Siquijor Island in April 1969 while at tropical depression strength (30 kt); reached Cat 3 (105 kt) over open sea.',
    noteCeb:
      'Direktang mitabok sa Siquijor niadtong Abril 1969 isip tropical depression (30 kt); miabot og Cat 3 (105 kt) sa lawod.',
  },
  {
    sid: '1970286N06143',
    shortLabel: '1970 Kate (Titang)',
    color: '#fb923c',
    dashed: false,
    noteEn:
      'Passed 67 km south of Siquijor across the Bohol Sea in October 1970 (63 kt locally; 130 kt Cat 4 lifetime peak).',
    noteCeb:
      'Miagi og 67 km sa habagatan sa Siquijor sa Bohol Sea niadtong Oktubre 1970 (63 kt sa duol; 130 kt Cat 4 kinakusgan).',
  },
  {
    sid: '1972335N06142',
    shortLabel: '1972 Therese (Undang)',
    color: '#38bdf8',
    dashed: false,
    noteEn:
      'Skirted 21 km from Siquijor in December 1972 with 60 kt sustained winds nearby (105 kt Cat 3 lifetime peak).',
    noteCeb:
      'Miagi og 21 km gikan sa Siquijor niadtong Disyembre 1972 dala ang 60 kt nga hangin sa duol (105 kt Cat 3 kinakusgan).',
  },
  {
    sid: '1977352N05171',
    shortLabel: '1977 Mary (1.4 km)',
    color: '#f59e0b',
    dashed: false,
    noteEn:
      'Closest non-crossing pass on record — just 1.4 km off Siquijor’s coast in January 1978 (1977 season; 95 kt Cat 2 lifetime peak).',
    noteCeb:
      'Pinakaduol nga pag-agi nga wala mitabok sa yuta — 1.4 km lang gikan sa baybayon sa Siquijor niadtong Enero 1978 (95 kt Cat 2 kinakusgan).',
  },
  {
    sid: '1984239N08146',
    shortLabel: '1984 Ike (Nitang)',
    color: '#4ade80',
    dashed: false,
    noteEn:
      'Major Category 3–4 typhoon passing 87 km north of Siquijor across Bohol and Southern Cebu in September 1984 (105 kt near Siquijor).',
    noteCeb:
      'Kusog nga Category 3–4 nga bagyo nga miagi og 87 km sa amihanan sa Siquijor sa Bohol ug Habagatang Cebu niadtong Septiyembre 1984 (105 kt sa duol).',
  },
  {
    sid: '2008104N08128',
    shortLabel: '2008 Neoguri (Ambo)',
    color: '#a3e635',
    dashed: false,
    noteEn:
      'Direct crossing of Siquijor Island in April 2008 as a developing tropical depression (25 kt) before intensifying to Cat 3 (100 kt) in the South China Sea.',
    noteCeb:
      'Direktang mitabok sa Siquijor niadtong Abril 2008 isip tropical depression (25 kt) sa wala pa nahimong Cat 3 (100 kt).',
  },
  {
    sid: '2011346N03156',
    shortLabel: '2011 Washi (Sendong)',
    color: '#22d3ee',
    dashed: false,
    noteEn:
      'Passed 39 km south of Siquijor through the Bohol Sea in December 2011 (50 kt), triggering catastrophic flash floods in Negros Oriental and Northern Mindanao.',
    noteCeb:
      'Miagi og 39 km sa habagatan sa Siquijor sa Bohol Sea niadtong Disyembre 2011 (50 kt), nga nagdala og grabeng baha sa Negros Oriental ug Amihanang Mindanao.',
  },
  {
    sid: '2012331N03157',
    shortLabel: '2012 Bopha (Pablo)',
    color: '#e879f9',
    dashed: false,
    noteEn:
      'Strongest cyclone to pass within 50 km of Siquijor — swept 20.5 km south at Category 3 intensity (100 kt / 185 kph) in December 2012 after reaching Cat 5 (150 kt).',
    noteCeb:
      'Pinakakusog nga bagyo sulod sa 50 km gikan sa Siquijor — miagi og 20.5 km sa habagatan sa kusog nga Category 3 (100 kt / 185 kph) niadtong Disyembre 2012 (Cat 5 kinakusgan).',
  },
  {
    sid: '2018039N08151',
    shortLabel: '2018 Sanba (Basyang)',
    color: '#2dd4bf',
    dashed: false,
    noteEn:
      'Most recent direct crossing of Siquijor Island (Feb 2018; 30 kt near Siquijor), six weeks after Bolaven (Agaton) also crossed the island.',
    noteCeb:
      'Pinakabag-ong direktang pagtabok sa Isla sa Siquijor (Peb 2018; 30 kt), unom ka semana human usab mitabok si Bolaven (Agaton).',
  },
  {
    sid: '2020353N06129',
    shortLabel: '2020 Krovanh (Vicky)',
    color: '#c084fc',
    dashed: false,
    noteEn:
      'Late-December 2020 Bohol Sea depression passing 21.5 km from Siquijor (20 kt locally; 30 kt lifetime peak).',
    noteCeb:
      'Bagyo sa Disyembre 2020 sa Bohol Sea nga miagi og 21.5 km gikan sa Siquijor (20 kt sa duol; 30 kt kinakusgan).',
  },
  {
    sid: '2021346N05145',
    shortLabel: '2021 Rai (Odette)',
    color: '#ef4444',
    dashed: false,
    noteEn:
      'Super Typhoon Rai (Cat 5 lifetime, 150 kt) tore 88 km north of Siquijor at Cat 4 strength (120 kt / 222 kph within 150 km) in Dec 2021, causing severe damage across the province.',
    noteCeb:
      'Si Super Typhoon Odette (Cat 5, 150 kt) miagi og 88 km sa amihanan sa Siquijor sa kusog nga Cat 4 (120 kt / 222 kph sulod sa 150 km) niadtong Dis 2021 ug nagbilin og dakong kadaot.',
  },
  {
    sid: '2026034N10137',
    shortLabel: '2026 Penha (Basyang)',
    color: '#38bdf8',
    dashed: true,
    noteEn:
      'Most recent close passage (Feb 2026, 48 km north of Siquijor, 29 kt locally; IBTrACS US-PROVISIONAL operational track).',
    noteCeb:
      'Pinakabag-ong duol nga pag-agi (Peb 2026, 48 km sa amihanan sa Siquijor, 29 kt sa duol; US-PROVISIONAL nga rekord sa IBTrACS).',
  },
];

const ATLAS_POSTERS = [
  {
    id: 'regional-atlas',
    src: '/maps/typhoons/siquijor-visayas-historical-atlas.webp',
    width: 2400,
    height: 1491,
    titleEn:
      'Complete 142-Year Siquijor & Visayas Historical Atlas (1884–2026)',
    titleCeb:
      'Kompletong 142-ka-Tuig nga Atlas sa Bagyo sa Siquijor ug Visayas (1884–2026)',
    captionEn:
      'All 519 Visayas & Bohol Sea tracks centered on Siquijor Island (50 / 100 / 150 km rings), Philippines national context (2,478 tracks), monthly seasonality, and decadal frequency.',
    captionCeb:
      'Tanang 519 ka agi sa bagyo sa Visayas ug Bohol Sea nga nakasentro sa Siquijor (50 / 100 / 150 km nga singsing), konteksto sa tibuok Pilipinas (2,478 ka bagyo), binulan nga pattern, ug kada dekada.',
  },
  {
    id: 'local-zoom-50km',
    src: '/maps/typhoons/siquijor-island-local-zoom-50km.webp',
    width: 2400,
    height: 1453,
    titleEn: 'Siquijor Island Close-Up: All Cyclones Within 50 km (1884–2026)',
    titleCeb:
      'Duol nga Mapa sa Isla sa Siquijor: Tanang Bagyo Sulod sa 50 km (1884–2026)',
    captionEn:
      'High-detail view of Siquijor’s six municipalities and surrounding Bohol Sea showing all 48 storms within 50 km and highlighting all 10 direct island crossings plus 4 closest benchmark storms.',
    captionCeb:
      'Detalyadong mapa sa unom ka lungsod sa Siquijor ug Bohol Sea nga nagpakita sa tanang 48 ka bagyo sulod sa 50 km, lakip ang 10 ka direktang pagtabok sa isla ug 4 ka pinakaduol nga bagyo.',
  },
  {
    id: 'landmark-typhoons',
    src: '/maps/typhoons/siquijor-visayas-landmark-typhoons.webp',
    width: 2400,
    height: 1453,
    titleEn:
      '14 Landmark Historical Typhoons of Siquijor & Southern Visayas (1886–2026)',
    titleCeb:
      '14 ka Halandumong Bagyo sa Siquijor ug Habagatang Visayas (1886–2026)',
    captionEn:
      'Individually traceable paths and chronological reference table of 14 benchmark storms — from the earliest direct crossing (1886) through Sendong (2011), Pablo (2012), Basyang (2018), Odette (2021), and Penha (2026).',
    captionCeb:
      'Tin-aw nga agi ug kronolohikal nga talaan sa 14 ka bantugang bagyo — gikan sa pinakaunang direktang pagtabok (1886) hangtod nila Sendong (2011), Pablo (2012), Basyang (2018), Odette (2021), ug Penha (2026).',
  },
];

export function buildTyphoonTracks() {
  const stormsDoc = readJson(STORMS_FILE);
  const pointsDoc = readJson(POINTS_FILE);
  const manifest = readJson(MANIFEST_FILE);
  const meta = stormsDoc.metadata;
  const stats = meta.summary_statistics;

  const compactStorms = stormsDoc.storms.map(s => ({
    sid: s.sid,
    season: s.season,
    month: s.month,
    name: s.name,
    pagasaName: s.pagasa_name || null,
    trackType: s.track_type,
    startUtc: s.start_time_utc,
    endUtc: s.end_time_utc,
    tier: s.siquijor_proximity_tier,
    crossedSiquijor: Boolean(s.crossed_siquijor_island),
    minDistKm: s.min_distance_siquijor_km,
    minDistCenterKm: s.min_distance_siquijor_center_km,
    crossedVisayas: Boolean(s.crossed_visayas_land),
    minDistVisayasKm: s.min_distance_visayas_km,
    provinces: s.visayas_provinces_crossed || [],
    pointCount: s.track_point_count,
    approach: {
      timeUtc: s.closest_approach_siquijor.time_utc,
      lat: s.closest_approach_siquijor.lat,
      lon: s.closest_approach_siquijor.lon,
      windKt: s.closest_approach_siquijor.wind_kt,
      windKph: s.closest_approach_siquijor.wind_kph,
      presHpa: s.closest_approach_siquijor.pres_hpa,
      cat: s.closest_approach_siquijor.category,
    },
    localPeak: {
      maxWindKt: s.siquijor_150km_peak.max_wind_kt,
      maxWindKph: s.siquijor_150km_peak.max_wind_kph,
      minPresHpa: s.siquijor_150km_peak.min_pressure_hpa,
      cat: s.siquijor_150km_peak.category,
    },
    visayasPeak: {
      maxWindKt: s.visayas_peak.max_wind_kt,
      maxWindKph: s.visayas_peak.max_wind_kph,
      minPresHpa: s.visayas_peak.min_pressure_hpa,
      cat: s.visayas_peak.category,
    },
    lifetimePeak: {
      maxWindKt: s.lifetime_peak.max_wind_kt,
      maxWindKph: s.lifetime_peak.max_wind_kph,
      minPresHpa: s.lifetime_peak.min_pressure_hpa,
      cat: s.lifetime_peak.category,
      windSource: s.lifetime_peak.wind_source,
    },
  }));

  const byMonth = MONTHS.map(({ month, key, ceb }) => {
    const row = stats.by_month[key];
    return {
      month,
      key,
      ceb,
      visayas: row.visayas_corridor_total,
      within100km: row.siquijor_within_100km,
      within50km: row.siquijor_within_50km,
      direct: row.siquijor_direct_crossing,
    };
  });

  const byDecade = Object.entries(stats.by_decade).map(([decade, row]) => ({
    decade,
    partial: decade === '1880s' || decade === '2020s',
    visayas: row.visayas_corridor_total,
    within150km: row.siquijor_within_150km,
    within100km: row.siquijor_within_100km,
    within50km: row.siquijor_within_50km,
    direct: row.siquijor_direct_crossing,
  }));

  const byVisayasProvinceDirectCrossings = Object.entries(
    stats.by_visayas_province_direct_crossings
  )
    .map(([province, count]) => ({ province, count }))
    .sort((a, b) => b.count - a.count || a.province.localeCompare(b.province));

  const directCrossingSids = compactStorms
    .filter(s => s.crossedSiquijor)
    .map(s => s.sid);

  const novToFebWithin100km = compactStorms.filter(
    s => s.minDistKm <= 100 && [11, 12, 1, 2].includes(s.month)
  ).length;

  const pagasaNamedCount = compactStorms.filter(s =>
    Boolean(s.pagasaName)
  ).length;

  const atlasPosters = ATLAS_POSTERS.map(poster => {
    const diskPath = 'public' + poster.src;
    return {
      ...poster,
      sizeBytes: existsSync(diskPath) ? statSync(diskPath).size : null,
    };
  });

  const derived = {
    metadata: {
      title: meta.title,
      description: meta.description,
      source: meta.source,
      sourceUrl: meta.source_url,
      boundariesSource: meta.boundaries_source,
      ibtracsLastModifiedUtc: meta.ibtracs_last_modified_utc,
      upstreamGeneratedUtc: meta.generated_utc,
      importedAt: manifest.importedAt,
      coverageYears: meta.coverage_years,
      earliestStormTimeUtc: meta.earliest_storm_time_utc,
      latestStormTimeUtc: meta.latest_storm_time_utc,
      provisionalNote: meta.provisional_note,
      siquijorCenter: meta.geographic_criteria.siquijor_center_reference,
      visayasProvinces: meta.geographic_criteria.visayas_provinces,
      inclusionRule: meta.geographic_criteria.inclusion_rule,
      intensityScale: meta.intensity_scale,
      stormCount: compactStorms.length,
      within100KmCount: stats.siquijor_within_100km,
      pointCount: pointsDoc.pointCount,
      philippinesPointCount: manifest.philippinesPointCount ?? 147173,
      pagasaNamedCount,
      hashes: {
        geojson: sha256(GEOJSON_FILE),
        csv: sha256(CSV_FILE),
        within100Km: sha256(WITHIN_100_FILE),
        points: sha256(POINTS_FILE),
        philippines: sha256(PHILIPPINES_FILE),
      },
      publicDownloads: {
        summaryCsv: '/data/typhoon-tracks-summary.csv',
        visayasGeojson: '/data/typhoon-tracks-visayas.geojson',
        siquijor100KmJson: '/data/typhoon-tracks-siquijor-100km.json',
        summaryJson: '/data/typhoon-tracks-summary.json',
        pointsJson: '/data/typhoon-tracks-points.json',
        philippinesJson: '/data/typhoon-tracks-philippines.json',
      },
    },
    stats: {
      totalPhilippines: stats.total_philippines_area_storms_1884_2026,
      totalVisayasCorridor: stats.total_visayas_siquijor_corridor_storms,
      directCrossings: stats.siquijor_direct_island_crossings,
      within25km: stats.siquijor_within_25km,
      within50km: stats.siquijor_within_50km,
      within100km: stats.siquijor_within_100km,
      within150km: stats.siquijor_within_150km,
      within200km: stats.siquijor_within_200km,
      novToFebWithin100km,
      byVisayasPeakCategory: stats.by_visayas_peak_category,
      bySiquijor100LifetimeCategory:
        stats.siquijor_within_100km_by_lifetime_category,
      bySiquijor100LocalCategory: stats.siquijor_within_100km_by_local_category,
      byMonth,
      byDecade,
      byVisayasProvinceDirectCrossings,
    },
    curated: {
      directCrossingSids,
      landmarks: LANDMARK_STORMS,
      atlasPosters,
    },
    storms: compactStorms,
  };

  return { derived };
}

export async function writeTyphoonTracks() {
  const { derived } = buildTyphoonTracks();
  mkdirSync('data/derived', { recursive: true });
  mkdirSync('public/data', { recursive: true });

  const formattedDerived = await generatedJson(derived);
  writeFileSync('data/derived/typhoon-tracks.json', formattedDerived);
  writeFileSync('public/data/typhoon-tracks-summary.json', formattedDerived);

  copyFileSync(CSV_FILE, 'public/data/typhoon-tracks-summary.csv');
  copyFileSync(GEOJSON_FILE, 'public/data/typhoon-tracks-visayas.geojson');
  copyFileSync(
    WITHIN_100_FILE,
    'public/data/typhoon-tracks-siquijor-100km.json'
  );
  copyFileSync(POINTS_FILE, 'public/data/typhoon-tracks-points.json');
  copyFileSync(PHILIPPINES_FILE, 'public/data/typhoon-tracks-philippines.json');

  return derived;
}
