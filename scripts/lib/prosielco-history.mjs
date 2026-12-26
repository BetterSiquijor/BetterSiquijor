import { generatedJson } from './generated-json.mjs';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));
const csvCell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';

const OUTAGE_CATEGORIES = new Set([
  'scheduled',
  'supply',
  'unscheduled',
  'emergency',
]);

const GCASH_WINDOWS = [
  { municipality: 'Siquijor', windowEn: '1st – 11th', windowCeb: '1 – 11' },
  { municipality: 'San Juan', windowEn: '4th – 13th', windowCeb: '4 – 13' },
  { municipality: 'Lazi', windowEn: '5th – 15th', windowCeb: '5 – 15' },
  { municipality: 'Maria', windowEn: '6th – 17th', windowCeb: '6 – 17' },
  {
    municipality: 'Enrique Villanueva',
    windowEn: '7th – 18th',
    windowCeb: '7 – 18',
  },
  { municipality: 'Larena', windowEn: '8th – 20th', windowCeb: '8 – 20' },
];

const KEY_MILESTONES = [
  {
    month: '2024-04',
    date: '2024-04-25',
    en: 'SIPCOR Phinma Unit #5 maintenance caused peak-hour overcapacity load shedding.',
    ceb: 'Nagpahinabo og peak-hour load shedding ang maintenance sa SIPCOR Unit #5.',
  },
  {
    month: '2025-06',
    date: '2025-06-15',
    en: 'NEA/PALECO 2-MW generator & SIPCOR 1-MW unit arrived; NEA cleared the 11-MW CSP.',
    ceb: 'Niabot ang 2-MW generator sa NEA/PALECO ug 1-MW sa SIPCOR; giaprobahan sa NEA ang 11-MW CSP.',
  },
  {
    month: '2025-07',
    date: '2025-07-31',
    en: 'Peak of the 2025 Siquijor power crisis (58 outage & supply advisories in one month).',
    ceb: 'Kinapungkayan sa krisis sa kuryente sa 2025 (58 ka pahibalo sa brownout sa usa ka bulan).',
  },
  {
    month: '2025-09',
    date: '2025-09-05',
    en: 'Switch-on of Total Power, Inc.’s 17.8-MW diesel plant; supply shortages dropped sharply.',
    ceb: 'Gi-switch on ang 17.8-MW nga planta sa Total Power, Inc. (TPI); mikunhod dayon ang load shedding.',
  },
  {
    month: '2026-02',
    date: '2026-02-04',
    en: '4-day coastal fuel shipping disruption caused temporary TPI load shedding until 9 tankers arrived Feb 7.',
    ceb: '4 ka adlaw nga kakulang sa fuel tungod sa kanseladong barko; miabot ang 9 ka tanker niadtong Peb 7.',
  },
  {
    month: '2026-12',
    date: '2026-12-14',
    en: 'Groundbreaking of Isla Dilaab / Vivant Energy 20.51-MW baseload plant (Brgy. Bogo, Maria) & 13 NEA-EC awards.',
    ceb: 'Groundbreaking sa 20.51-MW nga planta sa Isla Dilaab / Vivant (Brgy. Bogo, Maria) ug 13 ka pasidungog sa NEA.',
  },
];

function emptyBucket() {
  return {
    total: 0,
    outages: 0,
    scheduled: 0,
    supply: 0,
    unscheduled: 0,
    emergency: 0,
    billing: 0,
    office: 0,
    milestone: 0,
  };
}

function addRecord(bucket, rec) {
  bucket.total += 1;
  bucket[rec.category] += 1;
  if (OUTAGE_CATEGORIES.has(rec.category)) bucket.outages += 1;
}

function monthRange(startYm, endYm) {
  const out = [];
  let [y, m] = startYm.split('-').map(Number);
  const [ey, em] = endYm.split('-').map(Number);
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

export function buildProsielcoHistorySummary(
  dataset = readJSON('data/records/prosielco-history.json'),
  census = readJSON('data/records/census.json')
) {
  const records = dataset.records || [];
  const totals = { ...emptyBucket(), imageOnly: 0 };
  const yearMap = new Map();
  const monthMap = new Map();
  const townMap = new Map(
    census.municipalities.map(m => [m.name, emptyBucket()])
  );
  const feederMap = new Map();
  const substationMap = new Map();
  const providerMap = new Map();

  for (const ym of monthRange(
    dataset.metadata.dateRange.start.slice(0, 7),
    dataset.metadata.dateRange.end.slice(0, 7)
  )) {
    monthMap.set(ym, emptyBucket());
  }

  for (const rec of records) {
    addRecord(totals, rec);
    if (rec.isImageOnly) totals.imageOnly += 1;

    const yr = rec.date.slice(0, 4);
    if (!yearMap.has(yr)) yearMap.set(yr, emptyBucket());
    addRecord(yearMap.get(yr), rec);

    if (!monthMap.has(rec.month)) monthMap.set(rec.month, emptyBucket());
    addRecord(monthMap.get(rec.month), rec);

    for (const town of rec.towns || []) {
      if (townMap.has(town)) addRecord(townMap.get(town), rec);
    }
    for (const f of rec.feeders || []) {
      feederMap.set(f, (feederMap.get(f) || 0) + 1);
    }
    for (const s of rec.substations || []) {
      substationMap.set(s, (substationMap.get(s) || 0) + 1);
    }
    for (const p of rec.providers || []) {
      providerMap.set(p, (providerMap.get(p) || 0) + 1);
    }
  }

  // Update the July 2025 milestone count dynamically so it matches the exact monthly record count
  const jul2025 = monthMap.get('2025-07');
  const milestones = KEY_MILESTONES.map(m =>
    m.month === '2025-07' && jul2025
      ? {
          ...m,
          en: `Peak of the 2025 Siquijor power crisis (${jul2025.outages} outage & supply advisories in one month).`,
          ceb: `Kinapungkayan sa krisis sa kuryente sa 2025 (${jul2025.outages} ka pahibalo sa brownout sa usa ka bulan).`,
        }
      : m
  );

  return {
    metadata: dataset.metadata,
    totals,
    byYear: [...yearMap.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([year, stats]) => ({ year, ...stats })),
    byMonth: [...monthMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, stats]) => ({ month, ...stats })),
    byTown: [...townMap.entries()]
      .map(([town, stats]) => ({ town, ...stats }))
      .sort((a, b) => b.outages - a.outages || a.town.localeCompare(b.town)),
    byFeeder: [...feederMap.entries()]
      .map(([feeder, count]) => ({ feeder, count }))
      .sort((a, b) => b.count - a.count || a.feeder.localeCompare(b.feeder)),
    bySubstation: [...substationMap.entries()]
      .map(([substation, count]) => ({ substation, count }))
      .sort((a, b) => b.count - a.count),
    byProvider: [...providerMap.entries()]
      .map(([provider, count]) => ({ provider, count }))
      .sort((a, b) => b.count - a.count),
    milestones,
    gcashWindows: GCASH_WINDOWS,
  };
}

export function prosielcoHistoryCsv(
  dataset = readJSON('data/records/prosielco-history.json')
) {
  const headers = [
    'id',
    'published_at',
    'date',
    'month',
    'category',
    'towns',
    'barangays',
    'feeders',
    'substations',
    'providers',
    'is_image_only',
    'title',
    'excerpt',
    'url',
  ];
  const rows = (dataset.records || []).map(r => [
    r.id,
    r.publishedAt,
    r.date,
    r.month,
    r.category,
    (r.towns || []).join('; '),
    (r.barangays || []).join('; '),
    (r.feeders || []).join('; '),
    (r.substations || []).join('; '),
    (r.providers || []).join('; '),
    r.isImageOnly ? 'true' : 'false',
    r.title,
    r.excerpt,
    r.url,
  ]);
  return (
    [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') +
    '\r\n'
  );
}

export async function writeProsielcoHistory() {
  mkdirSync('data/derived', { recursive: true });
  mkdirSync('public/data', { recursive: true });
  const dataset = readJSON('data/records/prosielco-history.json');
  const summary = buildProsielcoHistorySummary(dataset);
  const summaryJson = await generatedJson(summary);
  writeFileSync('data/derived/prosielco-history-summary.json', summaryJson);
  writeFileSync('public/data/prosielco-history-summary.json', summaryJson);
  copyFileSync(
    'data/records/prosielco-history.json',
    'public/data/prosielco-history.json'
  );
  writeFileSync(
    'public/data/prosielco-history.csv',
    prosielcoHistoryCsv(dataset)
  );
}
