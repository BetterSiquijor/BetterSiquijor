// Opt-in refresh only. Site builds use the checked-in Siquijor Congress extract.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

/**
 * Extracts Siquijor-related House and Senate bills from BetterGov.ph Dataset 4
 * (Open Congress Data — `bettergovph/open-congress-data`, CC0 1.0) using the
 * GitHub API (via `gh`) to fetch matching TOML bill documents.
 *
 * Usage:
 *   npm run data:import:congress
 */

const DATASET_URL = 'https://data.bettergov.ph/datasets/4';
const REPO = 'bettergovph/open-congress-data';
const OUTPUT_FILE = 'data/records/congress-bills.json';

function ghJson(endpoint) {
  const out = execFileSync('gh', ['api', endpoint], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  return JSON.parse(out);
}

// Parse Open Congress TOML files via Python 3.12 stdlib `tomllib` for 100% TOML spec accuracy
function parseTomlBatch(items) {
  const payload = JSON.stringify(items);
  const out = execFileSync(
    'python3',
    [
      '-c',
      `
import sys, json, tomllib
items = json.loads(sys.stdin.read())
res = []
for it in items:
    try:
        parsed = tomllib.loads(it['text'])
        res.append({'relPath': it['relPath'], 'parsed': parsed})
    except Exception as e:
        res.append({'relPath': it['relPath'], 'error': str(e)})
print(json.dumps(res, default=str))
`,
    ],
    { input: payload, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  return JSON.parse(out);
}

// 1. Find all bill TOML files mentioning "Siquijor" in bettergovph/open-congress-data
const paths = new Set();
for (let page = 1; page <= 3; page++) {
  const res = ghJson(
    `search/code?q=Siquijor+path:data/document+repo:${REPO}&per_page=100&page=${page}`
  );
  for (const item of res.items || []) {
    if (item.path.endsWith('.toml')) paths.add(item.path);
  }
  if (!res.items || res.items.length < 100) break;
}

console.log(
  `Found ${paths.size} Open Congress bill TOML files mentioning Siquijor.`
);
assert(paths.size >= 50, 'Expected >=50 Siquijor bills in Open Congress Data');

// 2. Fetch raw TOML files in parallel batches directly from raw.githubusercontent.com
const pathList = [...paths].sort();
const rawItems = [];
const BATCH = 15;
for (let start = 0; start < pathList.length; start += BATCH) {
  const slice = pathList.slice(start, start + BATCH);
  const fetched = await Promise.all(
    slice.map(async relPath => {
      const rawUrl = `https://raw.githubusercontent.com/${REPO}/main/${relPath}`;
      const res = await fetch(rawUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${rawUrl}`);
      const text = await res.text();
      return { relPath, text };
    })
  );
  rawItems.push(...fetched);
}

const parsedBatch = parseTomlBatch(rawItems);
const bills = [];

for (const item of parsedBatch) {
  if (!item.parsed) continue;
  const t = item.parsed;
  const m = t.meta || {};
  const title = String(
    m.title || m.congress_website_title || t.title || ''
  ).trim();
  const longTitle = String(
    m.long_title ||
      m.congress_website_title ||
      m.congress_website_abstract ||
      ''
  ).trim();
  const combined = `${title} ${longTitle} ${JSON.stringify(m)}`;
  if (!/siquijor/i.test(combined)) continue;

  const chamber =
    t.subtype === 'SB' || item.relPath.includes('/sb/')
      ? 'Senate'
      : t.subtype === 'HB' || item.relPath.includes('/hb/')
        ? 'House of Representatives'
        : String(t.subtype || 'Congress');
  const congress =
    Number(
      m.congress || item.relPath.match(/\/(?:hb|sb)\/(\d+)\//)?.[1] || 0
    ) || null;
  const billNumber = String(
    t.name ||
      (t.subtype && m.bill_number
        ? `${t.subtype}N-${String(m.bill_number).padStart(5, '0')}`
        : '')
  ).trim();

  const statusArr = Array.isArray(t.status) ? t.status : [];
  const latestStatus = statusArr[statusArr.length - 1] || null;
  const status = latestStatus?.status
    ? String(latestStatus.status).trim()
    : null;
  const statusDate =
    latestStatus?.date && /^\d{4}-\d{2}-\d{2}/.test(String(latestStatus.date))
      ? String(latestStatus.date).slice(0, 10)
      : null;

  const dateFiled =
    m.date_filed && /^\d{4}-\d{2}-\d{2}/.test(String(m.date_filed))
      ? String(m.date_filed).slice(0, 10)
      : null;

  const republicAct =
    String(m.republic_act_no || m.ra_no || '').trim() ||
    (longTitle.match(/\bRepublic Act No\.\s*\d+\b/i)?.[0] ?? null);

  const pdfUrl =
    Array.isArray(m.download_url_sources) && m.download_url_sources[0]
      ? String(m.download_url_sources[0])
      : null;
  const officialPermalink =
    m.senate_website_permalink || m.ldr_website_permalink || pdfUrl || null;

  bills.push({
    id: String(t.id || item.relPath.split('/').pop().replace('.toml', '')),
    billNumber:
      billNumber || item.relPath.split('/').pop().replace('.toml', ''),
    chamber,
    congress,
    title: title || longTitle,
    longTitle: longTitle && longTitle !== title ? longTitle : null,
    scope: m.scope ? String(m.scope).trim() : null,
    status,
    statusDate,
    dateFiled,
    republicAct,
    authorsRaw: m.authors_raw ? String(m.authors_raw).trim() : null,
    subjects: Array.isArray(m.subjects) ? m.subjects.map(String) : [],
    pdfUrl,
    officialPermalink,
    sourcePath: item.relPath,
    sourceUrl: `https://github.com/${REPO}/blob/main/${item.relPath}`,
  });
}

assert(bills.length >= 50, 'Expected >=50 parsed Siquijor bills');
assert(
  bills.every(b => b.title && b.title.length > 5),
  'Every bill must have a parsed non-empty title'
);

bills.sort(
  (a, b) =>
    (b.congress ?? 0) - (a.congress ?? 0) ||
    String(b.dateFiled || '').localeCompare(String(a.dateFiled || '')) ||
    a.billNumber.localeCompare(b.billNumber)
);

const byCongressMap = new Map();
for (const b of bills) {
  if (!b.congress) continue;
  byCongressMap.set(b.congress, (byCongressMap.get(b.congress) || 0) + 1);
}

const out = {
  metadata: {
    bettergovDatasetId: 4,
    bettergovDatasetUrl: DATASET_URL,
    title:
      'Siquijor in the Philippine Congress — Bills & Measures (Open Congress Data)',
    publisher: 'BetterGov.ph Open Congress Data (Dataset 4)',
    license: 'CC0 1.0 Universal',
    repositoryUrl: `https://github.com/${REPO}`,
    extractedAt: '2027-01-01',
    billCount: bills.length,
    congresses: [...byCongressMap.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([congress, count]) => ({ congress, count })),
    chamberCounts: {
      house: bills.filter(b => b.chamber === 'House of Representatives').length,
      senate: bills.filter(b => b.chamber === 'Senate').length,
    },
    caveat:
      'Bills are matched from BetterGov.ph Open Congress Data (`bettergovph/open-congress-data`) by searching archived legislative documents mentioning Siquijor (8th–20th Congresses). Check official House of Representatives and Senate legislative portals for live bill status changes.',
  },
  bills,
};

mkdirSync('data/records', { recursive: true });
writeFileSync(OUTPUT_FILE, JSON.stringify(out, null, 2) + '\n');
console.log(
  `Imported Open Congress Dataset 4: ${bills.length} Siquijor bills across ${byCongressMap.size} Congresses (all titles verified).`
);
