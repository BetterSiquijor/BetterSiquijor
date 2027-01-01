// Opt-in refresh only. Site builds use the checked-in Siquijor DPWH project extract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readParquetBuffer } from './lib/parquet-read.mjs';

/**
 * Extracts all Siquijor DPWH infrastructure projects from BetterGov.ph Dataset 19
 * (`dpwh_transparency_data.parquet`, CC0 1.0) and cross-references them with
 * BetterGov.ph Dataset 2 (`flood_control.json`, CC0 1.0) by contractId without
 * double-counting.
 *
 * Excludes non-Siquijor false positives (e.g. Zamboanga del Norte 1st DEO) and
 * resolves municipality via Dataset 23 boundary polygons + description text.
 *
 * Usage:
 *   npm run data:import:dpwh -- /path/to/cache-dir
 *   npm run data:import:dpwh
 */

const DPWH_URL =
  'https://huggingface.co/datasets/bettergovph/dpwh-transparency-data/resolve/main/dpwh_transparency_data.parquet?download=true';
const FLOOD_URL =
  'https://raw.githubusercontent.com/bettergovph/bettergov/refs/heads/main/src/data/flood_control/flood_control.json';
const OUTPUT_FILE = 'data/records/dpwh-projects.json';

function pointInRing(lon, lat, ring) {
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

function pointInFeature(lon, lat, feat) {
  const [minLon, minLat, maxLon, maxLat] = feat.properties.bbox;
  if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat)
    return false;
  const g = feat.geometry;
  if (g.type === 'Polygon') {
    if (!pointInRing(lon, lat, g.coordinates[0])) return false;
    for (let h = 1; h < g.coordinates.length; h++) {
      if (pointInRing(lon, lat, g.coordinates[h])) return false;
    }
    return true;
  }
  if (g.type === 'MultiPolygon') {
    for (const poly of g.coordinates) {
      if (pointInRing(lon, lat, poly[0])) {
        let inHole = false;
        for (let h = 1; h < poly.length; h++) {
          if (pointInRing(lon, lat, poly[h])) inHole = true;
        }
        if (!inHole) return true;
      }
    }
  }
  return false;
}

function inferMunicipalityFromText(text) {
  const u = String(text || '').toUpperCase();
  if (/\bENRIQUE\s+VILLANUEVA\b|\bE\.\s*VILLANUEVA\b/.test(u))
    return 'Enrique Villanueva';
  if (/\bSAN\s+JUAN\b/.test(u)) return 'San Juan';
  if (/\bLARENA\b/.test(u)) return 'Larena';
  if (/\bLAZI\b/.test(u)) return 'Lazi';
  if (/\bMARIA\b/.test(u)) return 'Maria';
  if (
    /\bSIQUIJOR,\s*SIQUIJOR\b|\bMUNICIPALITY OF SIQUIJOR\b|\bPOBLACION,\s*SIQUIJOR\b/.test(
      u
    )
  )
    return 'Siquijor';
  return null;
}

function normalizeCategory(cat) {
  const c = String(cat || '').trim();
  if (!c) return 'Other';
  if (/flood\s*control/i.test(c)) return 'Flood Control and Drainage';
  if (/^buildings/i.test(c)) return 'Buildings and Facilities';
  if (/^roads/i.test(c)) return 'Roads';
  if (/^bridges/i.test(c)) return 'Bridges';
  if (/^water/i.test(c)) return 'Water Provision and Storage';
  return c;
}

function fmtDate(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return s || null;
}

async function loadBuf(cacheName, url) {
  const dirArg = process.argv[2];
  if (dirArg) {
    const p = join(dirArg, cacheName);
    if (existsSync(p)) return readFileSync(p);
  }
  console.log(`Downloading ${url}…`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

const brgyGeo = JSON.parse(
  readFileSync('data/geo/siquijor_boundaries_barangays.geojson', 'utf8')
);
const muniGeo = JSON.parse(
  readFileSync('data/geo/siquijor_boundaries_municipalities.geojson', 'utf8')
);

const dpwhBuf = await loadBuf('ds19_dpwh.parquet', DPWH_URL);
const dpwhSha = createHash('sha256').update(dpwhBuf).digest('hex');
const dpwhAll = await readParquetBuffer(dpwhBuf);

const fcBuf = await loadBuf('ds2_flood_control.json', FLOOD_URL);
const fcSha = createHash('sha256').update(fcBuf).digest('hex');
const fcJson = JSON.parse(fcBuf.toString('utf8'));
const fcByContractId = new Map();
for (const feat of fcJson.features || []) {
  const a = feat.attributes || {};
  if (String(a.Province || '').toUpperCase() === 'SIQUIJOR') {
    fcByContractId.set(String(a.ContractID || '').trim(), {
      projectId: a.ProjectID || null,
      projectComponentId: a.ProjectComponentID || null,
      componentDescription: a.ProjectComponentDescription || null,
      typeOfWork: a.TypeofWork || null,
      implementingOffice: a.ImplementingOffice || null,
      contractCostPhp: Number.isFinite(Number(a.ContractCost))
        ? Number(Number(a.ContractCost).toFixed(2))
        : null,
      abcPhp: Number.isFinite(Number(a.ABC))
        ? Number(Number(a.ABC).toFixed(2))
        : null,
      completionDateActual: a.CompletionDateActual || null,
      contractor: a.Contractor || null,
    });
  }
}

const projects = [];
let excludedNonSiquijorDeo = 0;

for (const r of dpwhAll) {
  const loc = r.location || {};
  const prov = String(loc.province || '');
  const reg = String(loc.region || '');
  const desc = String(r.description || '');
  const contractId = String(r.contractId || '').trim();
  const fcExtra = fcByContractId.get(contractId) || null;
  const isSiquijorDeo = /siquijor/i.test(prov);
  const mentionsSiquijor = /siquijor/i.test(desc);

  const rawLat = r.latitude != null ? Number(r.latitude) : null;
  const rawLon = r.longitude != null ? Number(r.longitude) : null;
  const inIslandBounds =
    Number.isFinite(rawLat) &&
    Number.isFinite(rawLon) &&
    rawLat >= 9.05 &&
    rawLat <= 9.35 &&
    rawLon >= 123.4 &&
    rawLon <= 123.75;

  const isRegionalOffice = /^(Region VII|Negros Island Region)$/i.test(prov);
  if (
    !isSiquijorDeo &&
    !mentionsSiquijor &&
    !fcExtra &&
    !(isRegionalOffice && inIslandBounds)
  ) {
    continue;
  }

  // Exclude projects clearly belonging to a non-Siquijor district engineering office
  if (!isSiquijorDeo && !fcExtra && prov && !isRegionalOffice) {
    excludedNonSiquijorDeo += 1;
    continue;
  }

  let brgyFeat = null;
  let muniFromGeo = null;
  if (inIslandBounds) {
    brgyFeat =
      brgyGeo.features.find(f => pointInFeature(rawLon, rawLat, f)) || null;
    if (brgyFeat) {
      muniFromGeo = brgyFeat.properties.municipality;
    } else {
      const mFeat = muniGeo.features.find(f =>
        pointInFeature(rawLon, rawLat, f)
      );
      if (mFeat) muniFromGeo = mFeat.properties.name;
    }
  }

  const textMuni = inferMunicipalityFromText(desc);
  // Prefer explicit municipality mentioned in project description when coordinates are approximate, fallback to polygon
  const municipality = textMuni || muniFromGeo || 'Province-wide / Unspecified';
  const catGroup = normalizeCategory(r.category);
  const isFloodControl =
    Boolean(fcExtra) ||
    /flood\s*control|drainage|shore\s*protection|seawall|slope\s*protection|revetment/i.test(
      `${r.category || ''} ${desc}`
    );

  const budgetPhp = Number.isFinite(Number(r.budget))
    ? Number(Number(r.budget).toFixed(2))
    : null;
  const amountPaidPhp = Number.isFinite(Number(r.amountPaid))
    ? Number(Number(r.amountPaid).toFixed(2))
    : null;
  const progressPct = Number.isFinite(Number(r.progress))
    ? Number(Number(r.progress).toFixed(1))
    : null;

  projects.push({
    contractId,
    description: desc.trim(),
    category: String(r.category || '').trim() || 'Other',
    categoryGroup: catGroup,
    status: String(r.status || '').trim() || 'Unknown',
    infraYear: r.infraYear ? Number(r.infraYear) : null,
    municipality,
    barangay: brgyFeat ? brgyFeat.properties.name : null,
    barangayPsgc: brgyFeat ? brgyFeat.properties.psgc : null,
    implementingOffice: prov || null,
    region: reg || null,
    contractor: String(r.contractor || '').trim() || null,
    programName: String(r.programName || '').trim() || null,
    sourceOfFunds: String(r.sourceOfFunds || '').trim() || null,
    budgetPhp,
    amountPaidPhp,
    progressPct,
    startDate: fmtDate(r.startDate),
    completionDate: fmtDate(r.completionDate),
    lat: inIslandBounds ? Number(rawLat.toFixed(6)) : null,
    lon: inIslandBounds ? Number(rawLon.toFixed(6)) : null,
    isFloodControl,
    inFloodControlDashboard: Boolean(fcExtra),
    ...(fcExtra ? { floodControlDashboard: fcExtra } : {}),
  });
}

projects.sort(
  (a, b) =>
    (b.infraYear ?? 0) - (a.infraYear ?? 0) ||
    (b.budgetPhp ?? 0) - (a.budgetPhp ?? 0) ||
    a.contractId.localeCompare(b.contractId)
);

const totalBudgetPhp = Number(
  projects.reduce((s, p) => s + (p.budgetPhp || 0), 0).toFixed(2)
);
const totalAmountPaidPhp = Number(
  projects.reduce((s, p) => s + (p.amountPaidPhp || 0), 0).toFixed(2)
);
const mappedCount = projects.filter(
  p => p.lat !== null && p.lon !== null
).length;
const floodControlCount = projects.filter(p => p.isFloodControl).length;
const dashboardMatchedCount = projects.filter(
  p => p.inFloodControlDashboard
).length;

const byYearMap = new Map();
const byCategoryMap = new Map();
const byMunicipalityMap = new Map();
const byContractorMap = new Map();
const byStatusMap = new Map();

for (const p of projects) {
  const yr = p.infraYear ?? 0;
  if (yr) {
    const y = byYearMap.get(yr) || {
      year: yr,
      count: 0,
      budgetPhp: 0,
      floodControlCount: 0,
    };
    y.count += 1;
    y.budgetPhp += p.budgetPhp || 0;
    if (p.isFloodControl) y.floodControlCount += 1;
    byYearMap.set(yr, y);
  }
  const c = byCategoryMap.get(p.categoryGroup) || {
    category: p.categoryGroup,
    count: 0,
    budgetPhp: 0,
  };
  c.count += 1;
  c.budgetPhp += p.budgetPhp || 0;
  byCategoryMap.set(p.categoryGroup, c);

  const m = byMunicipalityMap.get(p.municipality) || {
    municipality: p.municipality,
    count: 0,
    budgetPhp: 0,
    floodControlCount: 0,
  };
  m.count += 1;
  m.budgetPhp += p.budgetPhp || 0;
  if (p.isFloodControl) m.floodControlCount += 1;
  byMunicipalityMap.set(p.municipality, m);

  const st = byStatusMap.get(p.status) || {
    status: p.status,
    count: 0,
    budgetPhp: 0,
  };
  st.count += 1;
  st.budgetPhp += p.budgetPhp || 0;
  byStatusMap.set(p.status, st);

  if (p.contractor) {
    const k = byContractorMap.get(p.contractor) || {
      contractor: p.contractor,
      count: 0,
      budgetPhp: 0,
    };
    k.count += 1;
    k.budgetPhp += p.budgetPhp || 0;
    byContractorMap.set(p.contractor, k);
  }
}

const roundBudget = arr =>
  arr.map(x => ({ ...x, budgetPhp: Number(x.budgetPhp.toFixed(2)) }));

assert.equal(
  dashboardMatchedCount,
  fcByContractId.size,
  'All Dataset 2 Siquijor flood control contracts matched without double counting'
);

const out = {
  metadata: {
    bettergovDatasetIds: [19, 2],
    bettergovDatasetUrls: [
      'https://data.bettergov.ph/datasets/19',
      'https://data.bettergov.ph/datasets/2',
    ],
    title: 'DPWH Infrastructure & Flood Control Projects — Siquijor Province',
    publisher:
      'Department of Public Works and Highways via BetterGov.ph (Datasets 19 & 2)',
    license: 'CC0 1.0 Universal',
    extractedAt: '2027-01-01',
    nationwideDpwhCount: dpwhAll.length,
    projectCount: projects.length,
    mappedProjectCount: mappedCount,
    floodControlCount,
    floodControlDashboardCount: dashboardMatchedCount,
    excludedNonSiquijorDeo,
    totalBudgetPhp,
    totalAmountPaidPhp,
    yearRange: [
      Math.min(...projects.map(p => p.infraYear).filter(Boolean)),
      Math.max(...projects.map(p => p.infraYear).filter(Boolean)),
    ],
    sources: {
      dpwhTransparency: {
        url: DPWH_URL,
        bytes: dpwhBuf.length,
        sha256: dpwhSha,
      },
      floodControlDashboard: {
        url: FLOOD_URL,
        bytes: fcBuf.length,
        sha256: fcSha,
      },
    },
    caveat:
      'Budgets represent DPWH contract/allocated amounts reported in the DPWH Transparency Portal snapshot (Dataset 19); amountPaid is often reported as 0 in upstream records even for completed projects and should not be read as unpaid balances. Four Siquijor projects from BetterGov Dataset 2 (Flood Control Projects Dashboard) are cross-referenced by contractId rather than double-counted.',
  },
  summary: {
    byYear: roundBudget(
      [...byYearMap.values()].sort((a, b) => a.year - b.year)
    ),
    byCategory: roundBudget(
      [...byCategoryMap.values()].sort((a, b) => b.budgetPhp - a.budgetPhp)
    ),
    byMunicipality: roundBudget(
      [...byMunicipalityMap.values()].sort((a, b) => b.budgetPhp - a.budgetPhp)
    ),
    byStatus: roundBudget(
      [...byStatusMap.values()].sort((a, b) => b.count - a.count)
    ),
    topContractors: roundBudget(
      [...byContractorMap.values()].sort((a, b) => b.budgetPhp - a.budgetPhp)
    ).slice(0, 25),
  },
  projects,
};

mkdirSync('data/records', { recursive: true });
writeFileSync(OUTPUT_FILE, JSON.stringify(out, null, 2) + '\n');
console.log(
  `Imported ${projects.length} Siquijor DPWH projects (${mappedCount} mapped, ${floodControlCount} flood control, ${dashboardMatchedCount} enriched from Dataset 2; excluded ${excludedNonSiquijorDeo} non-Siquijor DEO rows).`
);
