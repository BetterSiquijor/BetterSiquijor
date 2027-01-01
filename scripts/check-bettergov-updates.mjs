// Checks data.bettergov.ph/api/v1/datasets for newer snapshots of tracked datasets.
// Usage: npm run data:check:bettergov

const TRACKED_DATASETS = [
  {
    id: 2,
    label: 'Flood Control Projects Dashboard',
    localFile: 'data/records/dpwh-projects.json',
    syncedVersion: '2025-09-21',
  },
  {
    id: 3,
    label: 'APC Political Dynasties Dataset',
    localFile: 'data/records/elections.json',
    syncedVersion: null,
  },
  {
    id: 4,
    label: 'Open Congress Data',
    localFile: 'data/records/congress-bills.json',
    syncedVersion: '2025-10-12',
  },
  {
    id: 5,
    label: 'Open PhilGEPS Data',
    localFile: 'data/records/procurement-summary.json',
    syncedVersion: '2026-11-10',
  },
  {
    id: 6,
    label: 'Raw Philippine Data',
    localFile: 'data/records/elections.json',
    syncedVersion: '2025-10-25',
  },
  {
    id: 8,
    label: 'BIR Regional Collection Statistics',
    localFile: 'data/records/bir-collections.json',
    syncedVersion: '2025-10-21',
  },
  {
    id: 9,
    label: 'BLGF LGU Fiscal Data (local XLSX opt-in)',
    localFile: 'scripts/import-blgf-local.mjs',
    syncedVersion: '2025-08-01',
  },
  {
    id: 15,
    label: 'CSC Inventory of Gov HR (local XLSX opt-in)',
    localFile: 'scripts/import-csc-local.mjs',
    syncedVersion: '2025-01-01',
  },
  {
    id: 17,
    label: 'BIR Zonal Values Linked to PSGC',
    localFile: 'data/records/zonal-values.json',
    syncedVersion: '2026-12-08',
  },
  {
    id: 19,
    label: 'DPWH Infrastructure Transparency',
    localFile: 'data/records/dpwh-projects.json',
    syncedVersion: '2025-11-29',
  },
  {
    id: 22,
    label: 'Project NOAH Hazard Maps',
    localFile: 'data/hazards/siquijor_noah_manifest.json',
    syncedVersion: '2026-04-11',
  },
  {
    id: 23,
    label: 'Philippine Barangay Boundaries',
    localFile: 'data/geo/siquijor_boundaries_barangays.geojson',
    syncedVersion: '2026-06-16',
  },
  {
    id: 25,
    label: 'OpenHalalan Elections',
    localFile: 'data/records/elections.json',
    syncedVersion: '2026-07-15',
  },
  {
    id: 26,
    label: 'Philippine Critical Facilities',
    localFile: 'data/records/critical-facilities.json',
    syncedVersion: '2026-11-12',
  },
  {
    id: 30,
    label: 'HOTOSM Cultural Places',
    localFile: 'data/osm/siquijor_cultural_places.geojson',
    syncedVersion: '2026-10-12',
  },
  {
    id: 31,
    label: 'HOTOSM Points of Interest',
    localFile: 'data/osm/siquijor_points_of_interest.geojson',
    syncedVersion: '2026-10-12',
  },
  {
    id: 32,
    label: 'HOTOSM Sea Ports',
    localFile: 'data/osm/siquijor_sea_ports.geojson',
    syncedVersion: '2026-10-12',
  },
  {
    id: 33,
    label: 'HOTOSM Airports',
    localFile: 'data/osm/siquijor_airports.geojson',
    syncedVersion: '2026-10-12',
  },
  {
    id: 34,
    label: 'HOTOSM Financial Services',
    localFile: 'data/osm/siquijor_financial_services.geojson',
    syncedVersion: '2026-10-12',
  },
  {
    id: 35,
    label: 'HOTOSM Health Facilities',
    localFile: 'data/osm/siquijor_health_facilities.geojson',
    syncedVersion: '2026-10-12',
  },
  {
    id: 40,
    label: 'HOTOSM Buildings (NOAH Exposure)',
    localFile: 'data/hazards/siquijor_building_exposure.json',
    syncedVersion: '2026-10-12',
  },
  {
    id: 42,
    label: 'Philippines OSM Vector Tiles (PMTiles)',
    localFile: 'data/geo/siquijor_osm_vector_manifest.json',
    syncedVersion: '2026-10-13',
  },
  {
    id: 44,
    label: 'COA ROSA Salaries',
    localFile: 'data/records/salaries.json',
    syncedVersion: '2026-12-01',
  },
  {
    id: 45,
    label: 'COA Annual Financial Reports (LGU)',
    localFile: 'data/records/coa-audits.json',
    syncedVersion: '2026-12-03',
  },
];

let updatesAvailable = 0;
console.log(
  'Checking data.bettergov.ph/api/v1/datasets for tracked datasets...\n'
);

for (const item of TRACKED_DATASETS) {
  const res = await fetch(
    `https://data.bettergov.ph/api/v1/datasets/${item.id}`,
    {
      headers: { 'User-Agent': 'BetterSiquijor-UpdateCheck/1.0' },
    }
  );
  if (!res.ok) {
    console.log(
      `[#${String(item.id).padStart(2, ' ')}] ERROR HTTP ${res.status} — ${item.label}`
    );
    continue;
  }
  const { data } = await res.json();
  const upstream = data?.latest_version_date || null;
  const changed = Boolean(
    upstream && item.syncedVersion && upstream > item.syncedVersion
  );
  if (changed) updatesAvailable += 1;
  const tag = changed ? 'UPDATE AVAILABLE' : 'up to date';
  console.log(
    `[#${String(item.id).padStart(2, ' ')}] ${tag.padEnd(16)} | synced=${(item.syncedVersion || 'n/a').padEnd(10)} | upstream=${(upstream || 'n/a').padEnd(10)} | ${item.label}`
  );
}

console.log(
  `\nChecked ${TRACKED_DATASETS.length} tracked BetterGov.ph datasets. Updates available: ${updatesAvailable}.`
);
