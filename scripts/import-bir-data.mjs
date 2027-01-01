// Opt-in refresh only. Site builds use the checked-in Siquijor BIR extracts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readParquetBuffer } from './lib/parquet-read.mjs';

/**
 * Extracts:
 * 1. Siquijor BIR Zonal Values linked to PSGC from BetterGov.ph Dataset 17
 *    (`entries_in_force.parquet`, CC0 1.0) -> `data/records/zonal-values.json`
 * 2. BIR Regional Collection Statistics for "Negros Oriental and Siquijor"
 *    (BIR RDO 79 combined reporting unit) from BetterGov.ph Dataset 8
 *    (Public Domain XLSX) -> `data/records/bir-collections.json`
 *
 * Usage:
 *   npm run data:import:bir -- /path/to/cache-dir
 */

const ZONAL_URL =
  'https://huggingface.co/datasets/bettergovph/bir-zonal-values/resolve/main/data/entries_in_force.parquet?download=true';
const ANNUAL_URL =
  'https://bir-cdn.bir.gov.ph/BIR/pdf/20250331_Auunual_Collection_PSCG_2005_2024%20(U).xlsx';
const MONTHLY_2025_URL =
  'https://bir-cdn.bir.gov.ph/BIR/pdf/20251021_toPSA_RegionalCollection_JanSep2025%20(D).xlsx';

const ZONAL_OUT = 'data/records/zonal-values.json';
const COLLECTIONS_OUT = 'data/records/bir-collections.json';

async function loadBuf(cacheName, url) {
  const dirArg = process.argv[2];
  if (dirArg) {
    const p = join(dirArg, cacheName);
    if (existsSync(p)) return { buf: readFileSync(p), localPath: p };
  }
  console.log(`Downloading ${url}…`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return { buf: Buffer.from(await res.arrayBuffer()), localPath: null };
}

function median(sorted) {
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
}

// 1. Dataset 17 — BIR Zonal Values
const census = JSON.parse(readFileSync('data/records/census.json', 'utf8'));
const brgyNameByPsgc = new Map();
const brgyByNormKey = new Map();
const norm = s =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
for (const m of census.municipalities) {
  for (const b of m.barangays) {
    brgyNameByPsgc.set(b.psgc, {
      municipality: m.name,
      barangay: b.name,
      psgc: b.psgc,
    });
    brgyByNormKey.set(`${norm(m.name)}:${norm(b.name)}`, b.psgc);
  }
}

const { buf: zonalBuf } = await loadBuf(
  'ds17_entries_in_force.parquet',
  ZONAL_URL
);
const zonalSha = createHash('sha256').update(zonalBuf).digest('hex');
const zonalAll = await readParquetBuffer(zonalBuf);

const siqRows = [];
for (const r of zonalAll) {
  if (
    r.province_code !== '1806100000' &&
    r.province_code !== '0706100000' &&
    !/siquijor/i.test(String(r.province_name || ''))
  ) {
    continue;
  }
  const muni = String(r.municipality_name || '').trim();
  let brgyCode = r.barangay_code ? String(r.barangay_code).trim() : null;
  let brgyName = r.barangay_name ? String(r.barangay_name).trim() : null;
  const zoneLabel = r.zone_label ? String(r.zone_label).trim() : null;

  // Resolve exact spelling variant like CAN-ASAGAN -> Canasagan only when unambiguous
  let resolvedByVariant = false;
  if (!brgyCode && zoneLabel) {
    const candidate = brgyByNormKey.get(`${norm(muni)}:${norm(zoneLabel)}`);
    if (candidate) {
      brgyCode = candidate;
      brgyName = brgyNameByPsgc.get(candidate).barangay;
      resolvedByVariant = true;
    }
  } else if (brgyCode && brgyNameByPsgc.has(brgyCode)) {
    brgyName = brgyNameByPsgc.get(brgyCode).barangay;
  }

  const val = Number(r.value_php_per_sqm);
  if (!Number.isFinite(val)) continue;

  siqRows.push({
    municipality: muni,
    municipalityCode: r.municipality_code || null,
    barangayCode: brgyCode,
    barangayName: brgyName,
    zoneLabel: zoneLabel || brgyName || null,
    barangayMatch: resolvedByVariant
      ? 'normalized_name'
      : r.barangay_match || null,
    street: String(r.street_subdivision || '').trim() || null,
    vicinity: String(r.vicinity || '').trim() || null,
    classification: String(r.classification || '').trim() || null,
    landGroup: String(r.land_group || 'other')
      .trim()
      .toLowerCase(),
    valuePhpPerSqm: Number(val.toFixed(2)),
    rdo: String(r.rdo || '').trim() || null,
    departmentOrder: String(r.department_order || '').trim() || null,
    sourceAttachmentUrl: r.source_attachment_url || null,
  });
}

siqRows.sort(
  (a, b) =>
    a.municipality.localeCompare(b.municipality) ||
    String(a.barangayName || a.zoneLabel || '').localeCompare(
      String(b.barangayName || b.zoneLabel || '')
    ) ||
    b.valuePhpPerSqm - a.valuePhpPerSqm
);

// Build municipality and barangay summary stats
const muniStatsMap = new Map();
const brgyStatsMap = new Map();
const landGroupMap = new Map();
const departmentOrders = new Set();

for (const row of siqRows) {
  if (row.departmentOrder) departmentOrders.add(row.departmentOrder);
  landGroupMap.set(row.landGroup, (landGroupMap.get(row.landGroup) || 0) + 1);

  const m = muniStatsMap.get(row.municipality) || {
    municipality: row.municipality,
    municipalityCode: row.municipalityCode,
    entryCount: 0,
    values: [],
    residentialValues: [],
    commercialValues: [],
    agriculturalValues: [],
    barangayCodes: new Set(),
  };
  m.entryCount += 1;
  m.values.push(row.valuePhpPerSqm);
  if (row.landGroup === 'residential')
    m.residentialValues.push(row.valuePhpPerSqm);
  if (row.landGroup === 'commercial')
    m.commercialValues.push(row.valuePhpPerSqm);
  if (row.landGroup === 'agricultural')
    m.agriculturalValues.push(row.valuePhpPerSqm);
  if (row.barangayCode) m.barangayCodes.add(row.barangayCode);
  muniStatsMap.set(row.municipality, m);

  if (row.barangayCode) {
    const b = brgyStatsMap.get(row.barangayCode) || {
      psgc: row.barangayCode,
      barangay: row.barangayName,
      municipality: row.municipality,
      entryCount: 0,
      values: [],
      residentialValues: [],
      commercialValues: [],
      agriculturalValues: [],
    };
    b.entryCount += 1;
    b.values.push(row.valuePhpPerSqm);
    if (row.landGroup === 'residential')
      b.residentialValues.push(row.valuePhpPerSqm);
    if (row.landGroup === 'commercial')
      b.commercialValues.push(row.valuePhpPerSqm);
    if (row.landGroup === 'agricultural')
      b.agriculturalValues.push(row.valuePhpPerSqm);
    brgyStatsMap.set(row.barangayCode, b);
  }
}

const summarizeVals = arr => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return {
    count: s.length,
    min: s[0],
    median: median(s),
    max: s[s.length - 1],
  };
};

const byMunicipality = [...muniStatsMap.values()]
  .sort((a, b) => a.municipality.localeCompare(b.municipality))
  .map(m => ({
    municipality: m.municipality,
    municipalityCode: m.municipalityCode,
    entryCount: m.entryCount,
    matchedBarangayCount: m.barangayCodes.size,
    overall: summarizeVals(m.values),
    residential: summarizeVals(m.residentialValues),
    commercial: summarizeVals(m.commercialValues),
    agricultural: summarizeVals(m.agriculturalValues),
  }));

const byBarangay = [...brgyStatsMap.values()]
  .sort((a, b) => a.psgc.localeCompare(b.psgc))
  .map(b => ({
    psgc: b.psgc,
    barangay: b.barangay,
    municipality: b.municipality,
    entryCount: b.entryCount,
    overall: summarizeVals(b.values),
    residential: summarizeVals(b.residentialValues),
    commercial: summarizeVals(b.commercialValues),
    agricultural: summarizeVals(b.agriculturalValues),
  }));

assert(
  siqRows.length >= 4500,
  'Expected >=4500 Siquijor BIR zonal value entries'
);

const zonalOut = {
  metadata: {
    bettergovDatasetId: 17,
    bettergovDatasetUrl: 'https://data.bettergov.ph/datasets/17',
    title: 'BIR Zonal Values — Siquijor Province (Linked to PSGC)',
    publisher: 'Bureau of Internal Revenue via BetterGov.ph (Dataset 17)',
    license: 'CC0 1.0 Universal',
    snapshotDate: '2026-12-07',
    extractedAt: '2027-01-01',
    sourceUrl: ZONAL_URL,
    sourceSha256: zonalSha,
    sourceBytes: zonalBuf.length,
    entryCount: siqRows.length,
    matchedBarangayCount: byBarangay.length,
    unmatchedZoneEntryCount: siqRows.filter(r => !r.barangayCode).length,
    departmentOrders: [...departmentOrders].sort(),
    landGroupCounts: Object.fromEntries(
      [...landGroupMap.entries()].sort((a, b) => b[1] - a[1])
    ),
    caveat:
      'Values are BIR zonal valuations in PHP per square meter from the in-force Department Order schedule (RDO 79 — Dumaguete City covering Negros Oriental and Siquijor). Combined barangay zone rows (such as "NORTH AND SOUTH POBLACION" or "ALL OTHER BARANGAYS") preserve their original BIR zoneLabel with null barangayCode. Always confirm current applicability with BIR RDO 79 before tax filing.',
  },
  byMunicipality,
  byBarangay,
  entries: siqRows,
};

mkdirSync('data/records', { recursive: true });
writeFileSync(ZONAL_OUT, JSON.stringify(zonalOut) + '\n');
console.log(
  `Imported BIR Dataset 17: ${siqRows.length} zonal value rows across ${byBarangay.length} matched barangays (${zonalOut.metadata.unmatchedZoneEntryCount} combined/general zone rows).`
);

// 2. Dataset 8 — BIR Regional Collection Statistics (parse XLSX cleanly via Python openpyxl)
const dirArg = process.argv[2];
const annualPath = dirArg ? join(dirArg, 'ds8_annual_2005_2024.xlsx') : null;
const monthlyPath = dirArg ? join(dirArg, 'ds8_monthly_2025.xlsx') : null;
assert(
  annualPath &&
    existsSync(annualPath) &&
    monthlyPath &&
    existsSync(monthlyPath),
  'Provide cache directory containing ds8_annual_2005_2024.xlsx and ds8_monthly_2025.xlsx'
);
const annualSha = createHash('sha256')
  .update(readFileSync(annualPath))
  .digest('hex');
const monthlySha = createHash('sha256')
  .update(readFileSync(monthlyPath))
  .digest('hex');

const pyParsed = JSON.parse(
  execFileSync(
    'python3',
    [
      '-c',
      `
import openpyxl, json, sys
wb1 = openpyxl.load_workbook(sys.argv[1], data_only=True)
ws1 = wb1[wb1.sheetnames[0]]
years = []
annual_vals = {}
for row in ws1.iter_rows(values_only=True):
    if row and row[0] == 'PARTICULARS':
        years = [int(x) for x in row[1:] if isinstance(x, (int, float)) and 2000 <= x <= 2030]
    if row and row[0] and 'siquijor' in str(row[0]).lower():
        label = str(row[0]).strip()
        for y, val in zip(years, row[1:1+len(years)]):
            annual_vals[y] = round(float(val), 4) if val is not None else None
        break

wb2 = openpyxl.load_workbook(sys.argv[2], data_only=True)
ws2 = wb2['PSA PSGC']
months_header = []
monthly_2025 = {}
for row in ws2.iter_rows(values_only=True):
    if row and row[0] == 'PARTICULARS':
        months_header = [str(x).strip() if x is not None else '' for x in row[1:]]
    if row and row[0] and 'siquijor' in str(row[0]).lower():
        for h, val in zip(months_header, row[1:]):
            if h and val is not None:
                monthly_2025[h] = round(float(val), 4)
        break

print(json.dumps({'label': label, 'annual': annual_vals, 'monthly2025': monthly_2025}))
`,
      annualPath,
      monthlyPath,
    ],
    { encoding: 'utf8' }
  )
);

const annualSeries = Object.entries(pyParsed.annual)
  .map(([y, v]) => ({ year: Number(y), amountPhpMillion: v }))
  .sort((a, b) => a.year - b.year);

const monthOrder = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
];
const monthly2025 = monthOrder
  .filter(m => pyParsed.monthly2025[m] !== undefined)
  .map((m, idx) => ({
    month: idx + 1,
    label: m[0] + m.slice(1).toLowerCase(),
    amountPhpMillion: pyParsed.monthly2025[m],
  }));

const ytd2025PhpMillion = Number(
  monthly2025.reduce((s, m) => s + m.amountPhpMillion, 0).toFixed(4)
);

const collectionsOut = {
  metadata: {
    bettergovDatasetId: 8,
    bettergovDatasetUrl: 'https://data.bettergov.ph/datasets/8',
    title:
      'BIR Internal Revenue Collections — Negros Oriental & Siquijor (RDO 79 Combined, CY 2005–Sep 2025)',
    publisher: 'Bureau of Internal Revenue via BetterGov.ph (Dataset 8)',
    license: 'Public Domain',
    extractedAt: '2027-01-01',
    reportedAreaLabel: pyParsed.label,
    unit: 'PHP million',
    scopeCaveat:
      'BIR publishes internal revenue collections under Revenue District Office No. 79 (Dumaguete City) as a combined figure for "Negros Oriental and Siquijor". These amounts are NOT Siquijor Province alone and cannot be split between the two provinces from this publication.',
    sources: {
      annual2005To2024: {
        url: ANNUAL_URL,
        sha256: annualSha,
        period: 'CY 2005–2024',
      },
      monthlyJanSep2025: {
        url: MONTHLY_2025_URL,
        sha256: monthlySha,
        period: 'Jan–Sep 2025',
      },
    },
  },
  annualSeries,
  monthly2025,
  ytd2025PhpMillion,
};

writeFileSync(COLLECTIONS_OUT, JSON.stringify(collectionsOut, null, 2) + '\n');
console.log(
  `Imported BIR Dataset 8: ${annualSeries.length} annual points (2005–2024) + ${monthly2025.length} monthly 2025 points for "${pyParsed.label}".`
);
