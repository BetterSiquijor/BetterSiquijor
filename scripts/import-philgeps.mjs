// Opt-in refresh only. Site builds use the checked-in Siquijor PhilGEPS extracts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readParquetBuffer } from './lib/parquet-read.mjs';

/**
 * Aggregates and deduplicates Siquijor procurement notices and awarded contracts
 * (2002–2025) from BetterGov.ph Dataset 5 (Open PhilGEPS Data, CC0 1.0).
 *
 * Strictly separates Approved Budget for the Contract (ABC ceilings) from
 * awarded contract amounts and deduplicates line items by bid_reference_no and
 * award_reference_no so multi-line tenders are never double-counted.
 *
 * Usage:
 *   npm run data:import:philgeps -- /path/to/ds5_philgeps_siquijor.parquet
 */

const DATASET_URL = 'https://data.bettergov.ph/datasets/5';
const SOURCE_URL =
  'https://huggingface.co/datasets/bettergovph/philgeps-v2/resolve/main/philgeps-2000-2025-typed.parquet?download=true';
const SUMMARY_OUT = 'data/records/procurement-summary.json';
const AWARDS_OUT = 'data/records/procurement-awards.json';

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : null;
}

function fmtDate(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return null;
}

function isLocalSiquijorEntity(entityName, entityProvince) {
  const prov = String(entityProvince || '').toLowerCase();
  const name = String(entityName || '').toLowerCase();
  if (prov === 'siquijor') return true;
  if (
    /siquijor|siquijo\b|larena|lazi\b|enrique villanueva|municipality of maria|municipality of san juan|siquijor state|metro siquijor/.test(
      name
    )
  ) {
    return true;
  }
  return false;
}

const inputArg = process.argv[2];
const inputPath =
  inputArg && inputArg.endsWith('.parquet')
    ? inputArg
    : inputArg
      ? join(inputArg, 'ds5_philgeps_siquijor.parquet')
      : null;
assert(
  inputPath && existsSync(inputPath),
  'Provide path to pre-filtered Siquijor PhilGEPS parquet (ds5_philgeps_siquijor.parquet)'
);

const buf = readFileSync(inputPath);
const sha256 = createHash('sha256').update(buf).digest('hex');
const rows = await readParquetBuffer(buf);
console.log(`Loaded ${rows.length} Siquijor PhilGEPS line-item rows.`);

// 1. Deduplicate bid notices by bid_reference_no
const noticesByRef = new Map();
// 2. Deduplicate awards by award_reference_no
const awardsByRef = new Map();

for (const r of rows) {
  const bidRef = r.bid_reference_no ? String(r.bid_reference_no).trim() : null;
  const awardRef = r.award_reference_no
    ? String(r.award_reference_no).trim()
    : null;
  const entity =
    String(r.procuring_entity_name || '').trim() || 'Unknown Entity';
  const entityProv = r.procuring_entity_province
    ? String(r.procuring_entity_province).trim()
    : null;
  const localEntity = isLocalSiquijorEntity(entity, entityProv);
  const abc = toNum(r.approved_budget);
  const contractAmt = toNum(r.contract_amount);
  const bidDate = fmtDate(r.bid_published_date);
  const awardDate = fmtDate(r.award_date) || fmtDate(r.award_published_date);
  const cls = String(r.classification || '').trim() || 'Unspecified';
  const mode = String(r.procurement_mode || '').trim() || 'Unspecified';

  if (bidRef) {
    const prev = noticesByRef.get(bidRef);
    if (!prev) {
      noticesByRef.set(bidRef, {
        bidRef,
        entity,
        localEntity,
        bidDate,
        abc,
        classification: cls,
        mode,
        status: String(r.bid_notice_status || '').trim() || null,
      });
    } else {
      if (abc !== null && (prev.abc === null || abc > prev.abc)) prev.abc = abc;
      if (!prev.bidDate && bidDate) prev.bidDate = bidDate;
    }
  }

  if (awardRef) {
    const prev = awardsByRef.get(awardRef);
    const title = String(r.award_title || r.notice_title || '').trim();
    const awardee = String(r.awardee_organization_name || '').trim() || null;
    if (!prev) {
      awardsByRef.set(awardRef, {
        awardRef,
        bidRef,
        entity,
        scope: localEntity ? 'local-entity' : 'regional-delivery',
        title,
        awardee,
        classification: cls,
        mode,
        businessCategory: String(r.business_category || '').trim() || null,
        fundingSource: String(r.funding_source || '').trim() || null,
        areaOfDelivery: String(r.area_of_delivery || '').trim() || null,
        abcPhp: abc,
        contractAmountPhp: contractAmt,
        bidDate,
        awardDate,
        year: Number((awardDate || bidDate || '0').slice(0, 4)) || null,
        status: String(r.award_notice_status || '').trim() || null,
      });
    } else {
      if (
        contractAmt !== null &&
        (prev.contractAmountPhp === null ||
          contractAmt > prev.contractAmountPhp)
      ) {
        prev.contractAmountPhp = contractAmt;
      }
      if (abc !== null && (prev.abcPhp === null || abc > prev.abcPhp)) {
        prev.abcPhp = abc;
      }
      if (!prev.awardee && awardee) prev.awardee = awardee;
      if (!prev.title && title) prev.title = title;
      if (!prev.awardDate && awardDate) {
        prev.awardDate = awardDate;
        prev.year = Number(awardDate.slice(0, 4)) || prev.year;
      }
    }
  }
}

const notices = [...noticesByRef.values()];
const awards = [...awardsByRef.values()].sort(
  (a, b) =>
    String(b.awardDate || b.bidDate || '').localeCompare(
      String(a.awardDate || a.bidDate || '')
    ) ||
    (b.contractAmountPhp ?? 0) - (a.contractAmountPhp ?? 0) ||
    a.awardRef.localeCompare(b.awardRef)
);

// Build summary aggregates
const byYearMap = new Map();
const byEntityMap = new Map();
const byAwardeeMap = new Map();
const byClassMap = new Map();
const byModeMap = new Map();

for (const n of notices) {
  const yr = n.bidDate ? Number(n.bidDate.slice(0, 4)) : null;
  if (yr && yr >= 2000 && yr <= 2026) {
    const y = byYearMap.get(yr) || {
      year: yr,
      noticeCount: 0,
      awardCount: 0,
      totalAbcPhp: 0,
      totalAwardedPhp: 0,
    };
    y.noticeCount += 1;
    y.totalAbcPhp += n.abc || 0;
    byYearMap.set(yr, y);
  }
  const e = byEntityMap.get(n.entity) || {
    entity: n.entity,
    scope: n.localEntity ? 'local-entity' : 'regional-delivery',
    noticeCount: 0,
    awardCount: 0,
    totalAbcPhp: 0,
    totalAwardedPhp: 0,
  };
  e.noticeCount += 1;
  e.totalAbcPhp += n.abc || 0;
  byEntityMap.set(n.entity, e);
}

for (const a of awards) {
  if (a.year && a.year >= 2000 && a.year <= 2026) {
    const y = byYearMap.get(a.year) || {
      year: a.year,
      noticeCount: 0,
      awardCount: 0,
      totalAbcPhp: 0,
      totalAwardedPhp: 0,
    };
    y.awardCount += 1;
    y.totalAwardedPhp += a.contractAmountPhp || 0;
    byYearMap.set(a.year, y);
  }
  const e = byEntityMap.get(a.entity) || {
    entity: a.entity,
    scope: a.scope,
    noticeCount: 0,
    awardCount: 0,
    totalAbcPhp: 0,
    totalAwardedPhp: 0,
  };
  e.awardCount += 1;
  e.totalAwardedPhp += a.contractAmountPhp || 0;
  byEntityMap.set(a.entity, e);

  if (a.awardee) {
    const w = byAwardeeMap.get(a.awardee) || {
      awardee: a.awardee,
      awardCount: 0,
      totalAwardedPhp: 0,
      entities: new Set(),
    };
    w.awardCount += 1;
    w.totalAwardedPhp += a.contractAmountPhp || 0;
    w.entities.add(a.entity);
    byAwardeeMap.set(a.awardee, w);
  }

  const c = byClassMap.get(a.classification) || {
    classification: a.classification,
    awardCount: 0,
    totalAwardedPhp: 0,
  };
  c.awardCount += 1;
  c.totalAwardedPhp += a.contractAmountPhp || 0;
  byClassMap.set(a.classification, c);

  const m = byModeMap.get(a.mode) || {
    mode: a.mode,
    awardCount: 0,
    totalAwardedPhp: 0,
  };
  m.awardCount += 1;
  m.totalAwardedPhp += a.contractAmountPhp || 0;
  byModeMap.set(a.mode, m);
}

const r2 = n => Number(n.toFixed(2));
const totalNoticeAbcPhp = r2(notices.reduce((s, n) => s + (n.abc || 0), 0));
const totalAwardedPhp = r2(
  awards.reduce((s, a) => s + (a.contractAmountPhp || 0), 0)
);
const localAwardsCount = awards.filter(a => a.scope === 'local-entity').length;
const dates = awards
  .map(a => a.awardDate || a.bidDate)
  .filter(Boolean)
  .sort();

assert(notices.length >= 20000, 'Expected >=20k Siquijor PhilGEPS notices');
assert(awards.length >= 10000, 'Expected >=10k Siquijor PhilGEPS awards');

const summaryOut = {
  metadata: {
    bettergovDatasetId: 5,
    bettergovDatasetUrl: DATASET_URL,
    title: 'Open PhilGEPS Procurement Archive — Siquijor Province (2002–2025)',
    publisher: 'PhilGEPS via BetterGov.ph (Dataset 5)',
    license: 'CC0 1.0 Universal',
    extractedAt: '2027-01-01',
    sourceUrl: SOURCE_URL,
    subsetSha256: sha256,
    rawLineItemCount: rows.length,
    uniqueNoticeCount: notices.length,
    uniqueAwardCount: awards.length,
    localEntityAwardCount: localAwardsCount,
    regionalDeliveryAwardCount: awards.length - localAwardsCount,
    totalNoticeAbcPhp,
    totalAwardedPhp,
    dateRange: [dates[0] || null, dates[dates.length - 1] || null],
    caveat:
      'Approved Budget for the Contract (ABC) values are procurement ceilings, not payments or final contract prices. Multi-line tenders are deduplicated by bid_reference_no (for notices) and award_reference_no (for awards) using each reference’s maximum reported ABC/contract amount so line items are not double-counted. Regional offices (such as DA Region VII or BFAR Region VII) delivering to Siquijor are tagged separately as regional-delivery.',
  },
  byYear: [...byYearMap.values()]
    .sort((a, b) => a.year - b.year)
    .map(y => ({
      ...y,
      totalAbcPhp: r2(y.totalAbcPhp),
      totalAwardedPhp: r2(y.totalAwardedPhp),
    })),
  topEntities: [...byEntityMap.values()]
    .sort(
      (a, b) =>
        b.totalAwardedPhp - a.totalAwardedPhp || b.noticeCount - a.noticeCount
    )
    .slice(0, 35)
    .map(e => ({
      ...e,
      totalAbcPhp: r2(e.totalAbcPhp),
      totalAwardedPhp: r2(e.totalAwardedPhp),
    })),
  topAwardees: [...byAwardeeMap.values()]
    .sort(
      (a, b) =>
        b.totalAwardedPhp - a.totalAwardedPhp || b.awardCount - a.awardCount
    )
    .slice(0, 40)
    .map(w => ({
      awardee: w.awardee,
      awardCount: w.awardCount,
      entityCount: w.entities.size,
      totalAwardedPhp: r2(w.totalAwardedPhp),
    })),
  byClassification: [...byClassMap.values()]
    .sort((a, b) => b.totalAwardedPhp - a.totalAwardedPhp)
    .map(c => ({ ...c, totalAwardedPhp: r2(c.totalAwardedPhp) })),
  byMode: [...byModeMap.values()]
    .sort((a, b) => b.awardCount - a.awardCount)
    .slice(0, 15)
    .map(m => ({ ...m, totalAwardedPhp: r2(m.totalAwardedPhp) })),
};

// Compact awards archive (loaded on demand from /data/procurement-awards.json)
const awardsOut = {
  metadata: {
    bettergovDatasetId: 5,
    bettergovDatasetUrl: DATASET_URL,
    extractedAt: '2027-01-01',
    awardCount: awards.length,
    dateRange: summaryOut.metadata.dateRange,
  },
  awards,
};

mkdirSync('data/records', { recursive: true });
writeFileSync(SUMMARY_OUT, JSON.stringify(summaryOut, null, 2) + '\n');
writeFileSync(AWARDS_OUT, JSON.stringify(awardsOut) + '\n');
console.log(
  `Imported PhilGEPS Dataset 5: ${notices.length} unique notices, ${awards.length} unique awards (${localAwardsCount} local entities, ${awards.length - localAwardsCount} regional delivery).`
);
