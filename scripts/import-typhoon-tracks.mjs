// Opt-in refresh only. Routine site builds use the checked-in extracts under data/typhoons/.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Imports the processed NOAA NCEI IBTrACS v04r01 Siquijor & Visayas Historical
 * Typhoon Tracks (1884–2026) bundle into canonical repository files under
 * `data/typhoons/`.
 *
 * Usage:
 *   npm run data:import:typhoons -- /path/to/siquijor_typhoon_folder
 */

const OUT_DIR = 'data/typhoons';
const FILES = {
  fullJson: 'siquijor_visayas_typhoon_tracks_1884_2026.json',
  within100Json: 'siquijor_within_100km_tracks_1884_2026.json',
  geojson: 'siquijor_visayas_typhoon_tracks_1884_2026.geojson',
  csv: 'siquijor_visayas_typhoon_summary_1884_2026.csv',
};

const sha256 = filePath =>
  createHash('sha256').update(readFileSync(filePath)).digest('hex');

export function importTyphoonTracks(sourceDir) {
  const srcRoot = resolve(sourceDir);
  for (const name of Object.values(FILES)) {
    const p = join(srcRoot, name);
    assert(existsSync(p), `Missing required input file: ${p}`);
  }

  const fullPath = join(srcRoot, FILES.fullJson);
  const sub100Path = join(srcRoot, FILES.within100Json);
  const geoPath = join(srcRoot, FILES.geojson);
  const csvPath = join(srcRoot, FILES.csv);

  const full = JSON.parse(readFileSync(fullPath, 'utf8'));
  const sub100 = JSON.parse(readFileSync(sub100Path, 'utf8'));
  const geo = JSON.parse(readFileSync(geoPath, 'utf8'));
  const csvLines = readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);

  assert(
    Array.isArray(full.storms) && full.storms.length > 0,
    'Full JSON must contain storms array'
  );
  assert.equal(
    geo.features.length,
    full.storms.length,
    'GeoJSON feature count must match full JSON storm count'
  );
  assert.equal(
    csvLines.length - 1,
    full.storms.length,
    'CSV row count must match full JSON storm count'
  );

  const computedSub100 = full.storms.filter(
    s => s.min_distance_siquijor_km <= 100
  );
  assert.equal(
    sub100.storms.length,
    computedSub100.length,
    'Within-100km JSON storm count must match <= 100 km subset of full JSON'
  );

  mkdirSync(OUT_DIR, { recursive: true });

  // Copy verbatim supplied GeoJSON, CSV, and within-100km JSON
  const outGeo = join(OUT_DIR, FILES.geojson);
  const outCsv = join(OUT_DIR, FILES.csv);
  const outSub100 = join(OUT_DIR, FILES.within100Json);
  copyFileSync(geoPath, outGeo);
  copyFileSync(csvPath, outCsv);
  copyFileSync(sub100Path, outSub100);

  // Split the 6.2 MB full JSON losslessly into:
  // 1) metadata + storm records (without verbose track point arrays)
  // 2) compact tuple-encoded per-point track fixes for all storms
  const stormsWithoutTrack = full.storms.map(s => {
    const copy = { ...s };
    delete copy.track;
    return copy;
  });

  const pointsBySid = {};
  let totalPoints = 0;
  for (const s of full.storms) {
    pointsBySid[s.sid] = s.track.map(p => [
      p.lat,
      p.lon,
      p.wind_kt,
      p.pres_hpa,
      typeof p.t === 'string' && p.t.endsWith(':00') ? p.t.slice(0, 16) : p.t,
      p.dist_siquijor_km,
      p.in_visayas_corridor ? 1 : 0,
      p.nature ?? null,
    ]);
    totalPoints += s.track.length;
  }

  const outStorms = join(
    OUT_DIR,
    'siquijor_visayas_typhoon_storms_1884_2026.json'
  );
  const outPoints = join(
    OUT_DIR,
    'siquijor_visayas_typhoon_points_1884_2026.json'
  );
  const outManifest = join(OUT_DIR, 'siquijor_typhoon_manifest.json');

  writeFileSync(
    outStorms,
    JSON.stringify({ metadata: full.metadata, storms: stormsWithoutTrack })
  );
  writeFileSync(
    outPoints,
    JSON.stringify({
      schema: [
        'lat',
        'lon',
        'wind_kt',
        'pres_hpa',
        'time_utc',
        'dist_siquijor_km',
        'in_visayas_corridor',
        'nature',
      ],
      stormCount: full.storms.length,
      pointCount: totalPoints,
      pointsBySid,
    })
  );

  const manifest = {
    importedAt: '2026-12-31',
    title: full.metadata.title,
    source: full.metadata.source,
    sourceUrl: full.metadata.source_url,
    boundariesSource: full.metadata.boundaries_source,
    ibtracsLastModifiedUtc: full.metadata.ibtracs_last_modified_utc,
    upstreamGeneratedUtc: full.metadata.generated_utc,
    coverageYears: full.metadata.coverage_years,
    earliestStormTimeUtc: full.metadata.earliest_storm_time_utc,
    latestStormTimeUtc: full.metadata.latest_storm_time_utc,
    stormCount: full.storms.length,
    within100KmCount: sub100.storms.length,
    pointCount: totalPoints,
    upstreamArchives: {
      [FILES.fullJson]: {
        bytes: statSync(fullPath).size,
        sha256: sha256(fullPath),
      },
      [FILES.within100Json]: {
        bytes: statSync(sub100Path).size,
        sha256: sha256(sub100Path),
      },
      [FILES.geojson]: {
        bytes: statSync(geoPath).size,
        sha256: sha256(geoPath),
      },
      [FILES.csv]: {
        bytes: statSync(csvPath).size,
        sha256: sha256(csvPath),
      },
    },
    canonicalFiles: {
      storms: {
        path: outStorms,
        bytes: statSync(outStorms).size,
        sha256: sha256(outStorms),
      },
      points: {
        path: outPoints,
        bytes: statSync(outPoints).size,
        sha256: sha256(outPoints),
      },
      within100Km: {
        path: outSub100,
        bytes: statSync(outSub100).size,
        sha256: sha256(outSub100),
      },
      geojson: {
        path: outGeo,
        bytes: statSync(outGeo).size,
        sha256: sha256(outGeo),
      },
      csv: {
        path: outCsv,
        bytes: statSync(outCsv).size,
        sha256: sha256(outCsv),
      },
    },
  };

  writeFileSync(outManifest, JSON.stringify(manifest, null, 2) + '\n');
  console.log(
    `Imported ${full.storms.length} Visayas & Siquijor storms (${sub100.storms.length} within 100 km, ${totalPoints.toLocaleString('en-US')} track points) into ${OUT_DIR}/.`
  );
  return manifest;
}

if (
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))
) {
  const dir = process.argv[2];
  if (!dir) {
    console.error(
      'Usage: node scripts/import-typhoon-tracks.mjs <path-to-processed-ibtracs-dir>'
    );
    process.exit(1);
  }
  importTyphoonTracks(dir);
}
