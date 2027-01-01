// Opt-in refresh only. Site builds use the checked-in Siquijor COA audit extract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readParquetBuffer } from './lib/parquet-read.mjs';

/**
 * Extracts Siquijor Province and all 6 municipalities' multi-year financial
 * profiles (CY 2002–2025), aggregated barangay financial profiles (CY 2010–2025),
 * COA audit opinions (CY 2009–2025), and itemized audit findings (CY 2017–2025)
 * from BetterGov.ph Dataset 45 (`bettergovph/coa-audits`, CC0 1.0).
 *
 * Canonicalizes upstream LGU ID variants (e.g. lgu_id 907/1858 for Enrique
 * Villanueva and lgu_id 15702 "Siqujor" PDF typo for Municipality of Siquijor)
 * while excluding non-Siquijor OCR artifacts (e.g. La Carlota College) and
 * isolating multi-LGU 2019 OCR merged blocks (lgu_id 14610, 14611).
 *
 * Usage:
 *   npm run data:import:coa -- /path/to/cache-dir
 *   npm run data:import:coa
 */

const BASE_URL =
  'https://huggingface.co/datasets/bettergovph/coa-audits/resolve/main/data';
const DATASET_URL = 'https://data.bettergov.ph/datasets/45';
const OUTPUT_FILE = 'data/records/coa-audits.json';

// Verified Siquijor LGU ID mapping from lgus_enriched.parquet + source PDF review
const LGU_MAP = new Map([
  [
    1587,
    {
      lguKey: 'province-siquijor',
      name: 'Province of Siquijor',
      lguType: 'province',
      psgc: '1806100000',
    },
  ],
  [
    907,
    {
      lguKey: 'enrique-villanueva',
      name: 'Enrique Villanueva',
      lguType: 'municipality',
      psgc: '1806101000',
    },
  ],
  [
    1858,
    {
      lguKey: 'enrique-villanueva',
      name: 'Enrique Villanueva',
      lguType: 'municipality',
      psgc: '1806101000',
    },
  ],
  [
    908,
    {
      lguKey: 'larena',
      name: 'Larena',
      lguType: 'municipality',
      psgc: '1806102000',
    },
  ],
  [
    909,
    {
      lguKey: 'lazi',
      name: 'Lazi',
      lguType: 'municipality',
      psgc: '1806103000',
    },
  ],
  [
    910,
    {
      lguKey: 'maria',
      name: 'Maria',
      lguType: 'municipality',
      psgc: '1806104000',
    },
  ],
  [
    911,
    {
      lguKey: 'san-juan',
      name: 'San Juan',
      lguType: 'municipality',
      psgc: '1806105000',
    },
  ],
  [
    912,
    {
      lguKey: 'siquijor',
      name: 'Siquijor',
      lguType: 'municipality',
      psgc: '1806106000',
    },
  ],
  [
    15702,
    {
      lguKey: 'siquijor',
      name: 'Siquijor',
      lguType: 'municipality',
      psgc: '1806106000',
      upstreamNameNote:
        'Upstream COA Volume II OCR typo "Siqujor" verified against audit finding text as Municipality of Siquijor',
    },
  ],
]);

const COMBINED_OCR_IDS = new Map([
  [
    14610,
    {
      label: 'Enrique Villanueva & Larena (2019 Vol. II combined OCR block)',
      municipalities: ['Enrique Villanueva', 'Larena'],
    },
  ],
  [
    14611,
    {
      label: 'Lazi, Maria & San Juan (2019 Vol. II combined OCR block)',
      municipalities: ['Lazi', 'Maria', 'San Juan'],
    },
  ],
]);

const TABLES = [
  'lgus_enriched',
  'lgu_financial_profiles',
  'barangay_financial_profiles',
  'lgu_audit_opinions',
  'lgu_audit_findings',
];

function numOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Number(n.toFixed(2));
}

async function readParquetTable(name) {
  const dirArg = process.argv[2];
  let buf;
  const url = `${BASE_URL}/${name}.parquet?download=true`;
  if (dirArg) {
    const p1 = join(dirArg, `ds45_${name}.parquet`);
    const p2 = join(dirArg, `${name}.parquet`);
    const chosen = existsSync(p1) ? p1 : p2;
    buf = readFileSync(chosen);
  } else {
    console.log(`Downloading ${url}…`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
    buf = Buffer.from(await res.arrayBuffer());
  }
  const sha256 = createHash('sha256').update(buf).digest('hex');
  const rows = await readParquetBuffer(buf);
  return { name, url, bytes: buf.length, sha256, totalRows: rows.length, rows };
}

const loaded = {};
const resources = {};
for (const t of TABLES) {
  const res = await readParquetTable(t);
  loaded[t] = res.rows;
  resources[t] = {
    url: res.url,
    bytes: res.bytes,
    sha256: res.sha256,
    nationwideRows: res.totalRows,
  };
}

// 1. LGU financial profiles (CY 2002-2025)
const financialProfiles = [];
for (const r of loaded.lgu_financial_profiles) {
  const id = Number(r.lgu_id);
  const meta = LGU_MAP.get(id);
  if (!meta) continue;
  financialProfiles.push({
    fiscalYear: Number(r.fiscal_year),
    lguKey: meta.lguKey,
    lguName: meta.name,
    lguType: meta.lguType,
    psgc: meta.psgc,
    upstreamLguId: id,
    rawLguName: r.raw_lgu_name || null,
    accountingStandard: r.accounting_standard || null,
    hasSubmittedFs: r.has_submitted_fs ?? null,
    assetsPhp: numOrNull(r.assets_php),
    liabilitiesPhp: numOrNull(r.liabilities_php),
    equityPhp: numOrNull(r.equity_php),
    revenuePhp: numOrNull(r.revenue_php),
    expensesPhp: numOrNull(r.expenses_php),
    netSubsidyPhp: numOrNull(r.net_financial_assistance_subsidy_php),
    surplusDeficitPhp: numOrNull(r.surplus_deficit_php),
    cashEndingPhp: numOrNull(r.cash_ending_php),
    sourceFile: r.source_file || null,
    sourcePage: r.source_page != null ? Number(r.source_page) : null,
  });
}
financialProfiles.sort(
  (a, b) => b.fiscalYear - a.fiscalYear || a.psgc.localeCompare(b.psgc)
);

// 2. Barangay financial profiles aggregated by municipality (CY 2010-2025)
const barangayProfiles = [];
for (const r of loaded.barangay_financial_profiles) {
  const id = Number(r.lgu_id);
  const meta = LGU_MAP.get(id);
  if (!meta || meta.lguType !== 'municipality') continue;
  barangayProfiles.push({
    fiscalYear: Number(r.fiscal_year),
    lguKey: meta.lguKey,
    municipality: meta.name,
    psgc: meta.psgc,
    upstreamLguId: id,
    totalBarangays:
      r.total_barangays != null ? Number(r.total_barangays) : null,
    barangaysWithFs:
      r.barangays_with_fs != null ? Number(r.barangays_with_fs) : null,
    submissionRatePct: numOrNull(r.submission_rate_pct),
    assetsPhp: numOrNull(r.assets_php),
    liabilitiesPhp: numOrNull(r.liabilities_php),
    equityPhp: numOrNull(r.equity_php),
    revenuePhp: numOrNull(r.revenue_php),
    expensesPhp: numOrNull(r.expenses_php),
    surplusDeficitPhp: numOrNull(r.surplus_deficit_php),
    sourceFile: r.source_file || null,
    sourcePage: r.source_page != null ? Number(r.source_page) : null,
  });
}
barangayProfiles.sort(
  (a, b) => b.fiscalYear - a.fiscalYear || a.psgc.localeCompare(b.psgc)
);

// 3. Audit opinions (CY 2009-2025) + isolated 2019 multi-LGU OCR blocks
const auditOpinions = [];
const combinedOcrNotes = [];
for (const r of loaded.lgu_audit_opinions) {
  const id = Number(r.lgu_id);
  const meta = LGU_MAP.get(id);
  if (meta) {
    auditOpinions.push({
      fiscalYear: Number(r.fiscal_year),
      lguKey: meta.lguKey,
      lguName: meta.name,
      lguType: meta.lguType,
      psgc: meta.psgc,
      upstreamLguId: id,
      rawLguName: r.raw_lgu_name || null,
      auditOpinion: r.audit_opinion || null,
      rawOpinion: r.raw_opinion || null,
      sourceFile: r.source_file || null,
      sourcePage: r.source_page != null ? Number(r.source_page) : null,
      ...(meta.upstreamNameNote
        ? { upstreamNameNote: meta.upstreamNameNote }
        : {}),
    });
  } else if (COMBINED_OCR_IDS.has(id)) {
    const info = COMBINED_OCR_IDS.get(id);
    combinedOcrNotes.push({
      fiscalYear: Number(r.fiscal_year),
      upstreamLguId: id,
      label: info.label,
      municipalities: info.municipalities,
      rawLguName: r.raw_lgu_name || null,
      auditOpinion: r.audit_opinion || null,
      sourceFile: r.source_file || null,
      sourcePage: r.source_page != null ? Number(r.source_page) : null,
      findings: [],
    });
  }
}
auditOpinions.sort(
  (a, b) => b.fiscalYear - a.fiscalYear || a.psgc.localeCompare(b.psgc)
);

// 4. Audit findings (CY 2017-2025)
const auditFindings = [];
for (const r of loaded.lgu_audit_findings) {
  const id = Number(r.lgu_id);
  const meta = LGU_MAP.get(id);
  if (meta) {
    auditFindings.push({
      findingId: String(r.finding_id),
      fiscalYear: Number(r.fiscal_year),
      lguKey: meta.lguKey,
      lguName: meta.name,
      lguType: meta.lguType,
      psgc: meta.psgc,
      upstreamLguId: id,
      auditOpinion: r.audit_opinion || null,
      findingOrder: r.finding_order != null ? Number(r.finding_order) : null,
      category: r.category || 'Other',
      findingText: String(r.finding_text || '').trim(),
      amountMentionedPhp: numOrNull(r.amount_mentioned_php),
      sourceFile: r.source_file || null,
      sourcePage: r.source_page != null ? Number(r.source_page) : null,
    });
  } else if (COMBINED_OCR_IDS.has(id)) {
    const block = combinedOcrNotes.find(
      b => b.upstreamLguId === id && b.fiscalYear === Number(r.fiscal_year)
    );
    if (block) {
      block.findings.push({
        findingId: String(r.finding_id),
        category: r.category || 'Other',
        findingText: String(r.finding_text || '').trim(),
        amountMentionedPhp: numOrNull(r.amount_mentioned_php),
        sourcePage: r.source_page != null ? Number(r.source_page) : null,
      });
    }
  }
}
auditFindings.sort(
  (a, b) =>
    b.fiscalYear - a.fiscalYear ||
    a.psgc.localeCompare(b.psgc) ||
    (a.findingOrder ?? 999) - (b.findingOrder ?? 999)
);

// Build canonical LGU list with latest profile + latest opinion
const lguMetaList = [
  {
    lguKey: 'province-siquijor',
    name: 'Province of Siquijor',
    lguType: 'province',
    psgc: '1806100000',
  },
  {
    lguKey: 'enrique-villanueva',
    name: 'Enrique Villanueva',
    lguType: 'municipality',
    psgc: '1806101000',
  },
  {
    lguKey: 'larena',
    name: 'Larena',
    lguType: 'municipality',
    psgc: '1806102000',
  },
  { lguKey: 'lazi', name: 'Lazi', lguType: 'municipality', psgc: '1806103000' },
  {
    lguKey: 'maria',
    name: 'Maria',
    lguType: 'municipality',
    psgc: '1806104000',
  },
  {
    lguKey: 'san-juan',
    name: 'San Juan',
    lguType: 'municipality',
    psgc: '1806105000',
  },
  {
    lguKey: 'siquijor',
    name: 'Siquijor',
    lguType: 'municipality',
    psgc: '1806106000',
  },
].map(m => {
  const latestFin = financialProfiles.find(f => f.lguKey === m.lguKey) || null;
  const latestOp = auditOpinions.find(o => o.lguKey === m.lguKey) || null;
  const finYears = financialProfiles
    .filter(f => f.lguKey === m.lguKey)
    .map(f => f.fiscalYear);
  const findingCount = auditFindings.filter(f => f.lguKey === m.lguKey).length;
  return {
    ...m,
    financialYearCount: finYears.length,
    latestFinancialYear: latestFin?.fiscalYear ?? null,
    latestRevenuePhp: latestFin?.revenuePhp ?? null,
    latestExpensesPhp: latestFin?.expensesPhp ?? null,
    latestAssetsPhp: latestFin?.assetsPhp ?? null,
    latestSurplusDeficitPhp: latestFin?.surplusDeficitPhp ?? null,
    latestAuditYear: latestOp?.fiscalYear ?? null,
    latestAuditOpinion: latestOp?.auditOpinion ?? null,
    findingCount,
  };
});

assert.equal(lguMetaList.length, 7, 'Province + 6 municipalities present');
assert(
  financialProfiles.length >= 160,
  'Expected >=160 LGU financial profiles'
);
assert(auditOpinions.length >= 45, 'Expected >=45 LGU audit opinions');
assert(auditFindings.length >= 140, 'Expected >=140 LGU audit findings');

const out = {
  metadata: {
    bettergovDatasetId: 45,
    bettergovDatasetUrl: DATASET_URL,
    title:
      'COA Annual Financial Reports, Audit Opinions & Findings — Siquijor LGUs (CY 2002–2025)',
    publisher: 'Commission on Audit via BetterGov.ph (Dataset 45)',
    license: 'CC0 1.0 Universal',
    extractedAt: '2027-01-01',
    financialProfileCount: financialProfiles.length,
    barangayProfileCount: barangayProfiles.length,
    auditOpinionCount: auditOpinions.length,
    auditFindingCount: auditFindings.length,
    combinedOcrBlockCount: combinedOcrNotes.length,
    financialYearRange: [
      Math.min(...financialProfiles.map(r => r.fiscalYear)),
      Math.max(...financialProfiles.map(r => r.fiscalYear)),
    ],
    opinionYearRange: [
      Math.min(...auditOpinions.map(r => r.fiscalYear)),
      Math.max(...auditOpinions.map(r => r.fiscalYear)),
    ],
    findingYearRange: [
      Math.min(...auditFindings.map(r => r.fiscalYear)),
      Math.max(...auditFindings.map(r => r.fiscalYear)),
    ],
    dataQualityNotes: [
      'Upstream lgu_id 907 ("E. Villanueva") and 1858 ("Enrique Villanueva") share PSGC 1806101000 and are merged canonically.',
      'Upstream lgu_id 15702 ("Siqujor" in 2022, 2024, and 2025 COA Volume II PDFs) is verified from the audit finding text as the Municipality of Siquijor (PSGC 1806106000).',
      'Non-Siquijor OCR artifacts present in upstream lgus_enriched (lgu_id 14601, 15637, 15641, 15871) are excluded.',
      'Two 2019 COA Volume II combined-row OCR blocks (lgu_id 14610 and 14611) spanning multiple municipalities are preserved separately under combinedOcrNotes rather than attributed to a single municipality.',
    ],
    resources,
  },
  lgus: lguMetaList,
  lguFinancialProfiles: financialProfiles,
  barangayFinancialProfiles: barangayProfiles,
  auditOpinions,
  auditFindings,
  combinedOcrNotes,
};

mkdirSync('data/records', { recursive: true });
writeFileSync(OUTPUT_FILE, JSON.stringify(out, null, 2) + '\n');
console.log(
  `Imported COA Dataset 45: ${financialProfiles.length} LGU financial profiles, ${barangayProfiles.length} barangay aggregates, ${auditOpinions.length} audit opinions, ${auditFindings.length} audit findings (+ ${combinedOcrNotes.length} 2019 multi-LGU OCR blocks).`
);
