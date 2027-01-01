import { generatedJson } from './generated-json.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import * as yaml from 'js-yaml';

const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));

const MONTH_MAP = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

const VALID_DATE = /^\d{4}-\d\d-\d\d$/;

function parseHumanDate(text) {
  const m = text.match(
    /(?:Source review|Reviewed|Retrieved and checked)\s*:?\s*\*?\*?(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\*?\*?/i
  );
  if (!m) return null;
  const month = MONTH_MAP[m[2].toLowerCase()];
  if (!month) return null;
  return `${m[3]}-${month}-${String(Number(m[1])).padStart(2, '0')}`;
}

function stripMarkdown(md) {
  return md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractIntroParagraph(md) {
  const lines = md.split(/\r?\n/);
  const buf = [];
  let started = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!started) {
      if (!line || line.startsWith('#')) continue;
      if (line.startsWith('|') || line.startsWith('---')) continue;
      started = true;
      buf.push(line);
    } else {
      if (!line || line.startsWith('#') || line.startsWith('|')) break;
      buf.push(line);
    }
  }
  const text = stripMarkdown(buf.join(' '));
  return text.length > 260 ? text.slice(0, 257).trimEnd() + '…' : text;
}

function extractFirstHttpsSource(md) {
  const sourcesIdx = md.search(/^##\s+Sources/m);
  const slice = sourcesIdx >= 0 ? md.slice(sourcesIdx) : md;
  const match = slice.match(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/);
  if (!match) return null;
  return {
    sourceName: match[1].split('—')[0].trim().slice(0, 80),
    sourceUrl: match[2],
  };
}

function inferGuideCategory(group, catSlug, slug) {
  if (
    slug.includes('bridge') ||
    slug.includes('road') ||
    slug === 'infrastructure'
  ) {
    return 'Road & Bridge';
  }
  if (
    slug.includes('utilities') ||
    slug.includes('brownout') ||
    slug.includes('power')
  ) {
    return 'Power & Utilities';
  }
  if (
    catSlug === 'tourism' &&
    (slug.includes('ferr') ||
      slug.includes('airport') ||
      slug.includes('transit') ||
      slug.includes('port'))
  ) {
    return 'Transport & Ferries';
  }
  if (catSlug === 'transparency' || slug.includes('ordinance')) {
    return 'Local Ordinance';
  }
  if (group === 'government' || catSlug === 'citizen-services') {
    return 'Civic & Public Services';
  }
  return 'Civic & Public Services';
}

function formatMonthLabel(ym, bisaya) {
  const m = ym.match(/^(\d{4})-(\d{2})$/);
  if (!m) return ym;
  const namesEn = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const namesCeb = [
    'Enero',
    'Pebrero',
    'Marso',
    'Abril',
    'Mayo',
    'Hunyo',
    'Hulyo',
    'Agosto',
    'Septiyembre',
    'Oktubre',
    'Nobiyembre',
    'Disyembre',
  ];
  const idx = Number(m[2]) - 1;
  if (idx < 0 || idx > 11) return ym;
  return `${(bisaya ? namesCeb : namesEn)[idx]} ${m[1]}`;
}

export function buildUpdatesFeed({
  manualData = readJSON('data/records/updates.json'),
  community = readJSON('data/records/community.json'),
  communitySources = readJSON('data/sources/community-sources.json'),
  guideExports = readJSON('data/guide-exports.json'),
  serviceSources = readJSON('data/sources/service-sources.json'),
  businessSources = readJSON('data/sources/business-service-sources.json'),
  citizenSources = readJSON('data/sources/citizen-service-sources.json'),
  communityPages = readJSON('src/data/community.json'),
  cebLocale = readJSON('public/locales/ceb/common.json'),
} = {}) {
  const autoSince = manualData.autoSince || '2026-12-22';
  const latestPowerNoticeBaseline =
    manualData.autoBaselines?.powerNoticeDate || '2026-12-23';
  const latestPowerMonthBaseline =
    manualData.autoBaselines?.powerMonth || '2026-11';

  const sourceById = new Map();
  for (const reg of [
    communitySources,
    serviceSources,
    businessSources,
    citizenSources,
  ]) {
    for (const s of reg.sources || []) {
      sourceById.set(s.id, s);
    }
  }

  // Map covered keys -> highest publishedAt of curated entry covering it.
  // If a record/guide is later updated with a strictly newer date than its
  // curated entry, an automatic update card will still be emitted.
  const coveredUntil = new Map();
  for (const item of manualData.updates) {
    for (const key of item.covers || []) {
      const prev = coveredUntil.get(key) || '';
      if (item.publishedAt > prev) coveredUntil.set(key, item.publishedAt);
    }
  }
  const isCoveredAt = (key, dateStr) => {
    const until = coveredUntil.get(key);
    return Boolean(until && (!dateStr || dateStr <= until));
  };

  const derived = [];

  // 1. Auto-detect new PROSIELCO power interruption / office notices
  const noticesBySource = new Map();
  for (const notice of community.power?.notices || []) {
    const srcId = notice.sourceIds?.[0] || '';
    const src = sourceById.get(srcId);
    const noticeDate = notice.date;
    const isNewByDate = noticeDate > latestPowerNoticeBaseline;
    const isUncoveredSource =
      src &&
      src.reviewedAt >= autoSince &&
      !isCoveredAt(`power-source:${srcId}`, src.reviewedAt);

    if (!isNewByDate && !isUncoveredSource) continue;
    if (isCoveredAt(`power-notice:${noticeDate}`, noticeDate)) continue;

    const groupKey = `${srcId || 'notice'}:${noticeDate}`;
    if (!noticesBySource.has(groupKey)) noticesBySource.set(groupKey, []);
    noticesBySource.get(groupKey).push(notice);
  }
  for (const [groupKey, group] of noticesBySource) {
    const first = group[0];
    const src = sourceById.get(first.sourceIds?.[0]);
    const towns = group.some(n => !n.towns?.length)
      ? []
      : [...new Set(group.flatMap(n => n.towns))];
    const publishedAt =
      src?.reviewedAt && VALID_DATE.test(src.reviewedAt)
        ? src.reviewedAt
        : first.date;
    const hasEmergency = group.some(n => n.kind === 'emergency');
    derived.push({
      id: `auto-power-${groupKey.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}`,
      publishedAt,
      effectiveDate: first.date,
      ...(group.every(n => n.start && n.end) && {
        startsAt: group.map(n => n.start).sort()[0],
        endsAt: group
          .map(n => n.end)
          .sort()
          .at(-1),
      }),
      category: 'Power & Utilities',
      urgency: 'advisory',
      autoGenerated: true,
      towns,
      title:
        group.length === 1
          ? `PROSIELCO ${hasEmergency ? 'emergency power interruption' : 'power advisory'} (${first.date})`
          : `PROSIELCO ${group.length} power advisories for ${first.date}`,
      cebTitle:
        group.length === 1
          ? `Pahibalo sa PROSIELCO${hasEmergency ? ' (emerhensiya)' : ''} (${first.date})`
          : `PROSIELCO: ${group.length} ka pahibalo sa kuryente (${first.date})`,
      summary: first.en,
      cebSummary: first.ceb,
      highlights:
        group.length > 1
          ? group.slice(0, 3).map(n => ({
              en: `${(n.towns || []).join(', ') || 'Siquijor'}: ${n.en}`,
              ceb: `${(n.towns || []).join(', ') || 'Siquijor'}: ${n.ceb}`,
            }))
          : undefined,
      to: '/services/citizen-services/brownouts',
      ctaEn: 'Open Brownout Tracker',
      ctaCeb: 'Ablihi ang Brownout Tracker',
      secondaryTo: '/services/citizen-services/utilities',
      secondaryEn: 'Utility contacts',
      secondaryCeb: 'Kontak sa utility',
      sourceName: src?.publisher || 'PROSIELCO',
      sourceUrl: src?.url || 'https://prosielco.com/',
    });
  }

  // 2. Auto-detect new monthly PROSIELCO power rate sheets
  for (const m of community.power?.months || []) {
    if (m.month <= latestPowerMonthBaseline) continue;
    const key = `power-month:${m.month}`;
    const rateSrc = sourceById.get(community.power.sourceIds?.[0]);
    const publishedAt =
      rateSrc?.reviewedAt && rateSrc.reviewedAt >= autoSince
        ? rateSrc.reviewedAt
        : `${m.month}-01`;
    if (isCoveredAt(key, publishedAt)) continue;
    derived.push({
      id: `auto-power-rate-${m.month}`,
      publishedAt,
      effectiveDate: m.month,
      category: 'Power & Utilities',
      urgency: 'update',
      autoGenerated: true,
      towns: [],
      title: `PROSIELCO ${formatMonthLabel(m.month, false)} power rates updated (₱${m.rates[0]}/kWh residential)`,
      cebTitle: `Bag-ong presyo sa kuryente sa PROSIELCO alang sa ${formatMonthLabel(m.month, true)} (₱${m.rates[0]}/kWh panimalay)`,
      summary: `Updated monthly PROSIELCO electricity rates for ${formatMonthLabel(m.month, false)} across all six consumer classes, starting at ₱${m.rates[0]}/kWh for Residential consumers.`,
      cebSummary: `Gi-update ang binulan nga presyo sa kuryente sa PROSIELCO alang sa ${formatMonthLabel(m.month, true)} sa tanang unom ka klase sa konsumedor, ₱${m.rates[0]}/kWh para sa panimalay.`,
      to: '/services/citizen-services/brownouts',
      ctaEn: 'Compare monthly rates',
      ctaCeb: 'Itandi ang presyo sa kuryente',
      sourceName: rateSrc?.publisher || 'PROSIELCO',
      sourceUrl: rateSrc?.url || 'https://prosielco.com/2025-power-rate/',
    });
  }

  // 3. Auto-detect new or updated listings in community.json
  const listingConfig = {
    infrastructure: {
      category: 'Road & Bridge',
      ctaEn: 'View infrastructure tracker',
      ctaCeb: 'Tan-awa ang mga proyekto',
    },
    ordinances: {
      category: 'Local Ordinance',
      ctaEn: 'View ordinance',
      ctaCeb: 'Tan-awa ang ordinansa',
    },
    events: {
      category: 'Civic & Public Services',
      ctaEn: 'View events calendar',
      ctaCeb: 'Tan-awa ang kalendaryo',
    },
    scholarships: {
      category: 'Civic & Public Services',
      ctaEn: 'View scholarship',
      ctaCeb: 'Tan-awa ang scholarship',
    },
    'public-markets': {
      category: 'Civic & Public Services',
      ctaEn: 'View public markets',
      ctaCeb: 'Tan-awa ang mga merkado',
    },
  };

  for (const [slug, cfg] of Object.entries(listingConfig)) {
    const page = communityPages[slug];
    if (!page) continue;
    for (const item of community.listings?.[slug] || []) {
      const src = sourceById.get(item.sourceIds?.[0]);
      const reviewedAt = src?.reviewedAt || '';
      const asOf = VALID_DATE.test(item.asOf || '') ? item.asOf : '';
      const latestDate =
        [reviewedAt, asOf].filter(Boolean).sort().at(-1) || autoSince;
      const key = `${slug}:${item.id}`;

      const isFresh = reviewedAt >= autoSince || asOf >= autoSince;
      if (!isFresh || isCoveredAt(key, latestDate)) continue;

      const isClosure = /closure|closed|advisory/i.test(
        `${item.tag} ${item.title}`
      );
      const trackerUrl =
        item.localPage ||
        `/${page.category}/${slug}?q=${encodeURIComponent(item.title)}`;

      derived.push({
        id: `auto-${slug}-${item.id}`,
        publishedAt: VALID_DATE.test(latestDate) ? latestDate : autoSince,
        effectiveDate: asOf || null,
        category: cfg.category,
        urgency: isClosure ? 'advisory' : 'update',
        autoGenerated: true,
        towns: item.town ? [item.town] : [],
        title: `${item.title} (${item.tag})`,
        cebTitle: `${item.title} (${cebLocale.labels?.[item.tag] || item.tag})`,
        summary: item.en,
        cebSummary: item.ceb,
        to: trackerUrl,
        ctaEn: item.localPage ? 'Read full advisory' : cfg.ctaEn,
        ctaCeb: item.localPage ? 'Basaha ang pahibalo' : cfg.ctaCeb,
        secondaryTo: item.localPage
          ? `/${page.category}/${slug}${item.town ? `?town=${encodeURIComponent(item.town)}` : ''}`
          : undefined,
        secondaryEn: item.localPage ? page.title : undefined,
        secondaryCeb: item.localPage ? page.cebTitle : undefined,
        sourceName: src?.publisher || 'BetterSiquijor source record',
        sourceUrl:
          src?.url || 'https://github.com/BetterSiquijor/BetterSiquijor',
      });
    }
  }

  // 4. Auto-detect new ferry/bus schedule sources in community.json ferries
  const ferriesBySource = new Map();
  for (const row of community.ferries || []) {
    for (const sid of row.sourceIds || []) {
      const src = sourceById.get(sid);
      if (!src || !(src.reviewedAt >= autoSince)) continue;
      if (isCoveredAt(`ferry-source:${sid}`, src.reviewedAt)) continue;
      if (!ferriesBySource.has(sid)) ferriesBySource.set(sid, []);
      ferriesBySource.get(sid).push(row);
    }
  }
  for (const [sid, rows] of ferriesBySource) {
    const src = sourceById.get(sid);
    const routesSummary = [
      ...new Set(rows.map(r => `${r.from} ↔ ${r.to}`)),
    ].slice(0, 3);
    derived.push({
      id: `auto-ferry-${sid}`,
      publishedAt: src.reviewedAt,
      effectiveDate: src.sourceDate || null,
      category: 'Transport & Ferries',
      urgency: 'update',
      autoGenerated: true,
      towns: [],
      title: `${src.publisher} schedule updated: ${src.title}`,
      cebTitle: `Gi-update ang iskedyul sa ${src.publisher}: ${src.title}`,
      summary:
        src.coverage ||
        `Updated departure schedules (${routesSummary.join(', ')}) added to the Ferry Finder.`,
      cebSummary: `Gi-update ang iskedyul sa biyahe sa ${src.publisher} (${routesSummary.join(', ')}) sa Ferry Finder.`,
      to: '/services/tourism/ferries',
      ctaEn: 'Check Ferry Finder',
      ctaCeb: 'Tan-awa sa Ferry Finder',
      sourceName: src.publisher,
      sourceUrl: src.url,
    });
  }

  // 5. Auto-detect newly added or newly updated service/government Markdown guides
  const guideMetaByPath = new Map();
  for (const group of guideExports.groups || []) {
    for (const g of group.guides || []) {
      guideMetaByPath.set(g.path, g);
    }
  }
  const communityMirrorPaths = new Set(
    Object.entries(communityPages).map(
      ([slug, p]) => `content/${p.category}/${slug}.md`
    )
  );

  for (const group of ['services', 'government']) {
    const categories = yaml.load(
      readFileSync(`src/data/${group}.yaml`, 'utf8')
    ).categories;
    for (const cat of categories) {
      if (cat.slug === 'municipalities' || cat.slug === 'sources') continue;
      const index = yaml.load(
        readFileSync(`content/${group}/${cat.slug}/index.yaml`, 'utf8')
      );
      for (const page of index.pages || []) {
        const filePath = `content/${group}/${cat.slug}/${page.slug}.md`;
        if (communityMirrorPaths.has(filePath) || !existsSync(filePath)) {
          continue;
        }
        const md = readFileSync(filePath, 'utf8');
        const exportMeta = guideMetaByPath.get(filePath);
        const reviewedDate = exportMeta?.reviewed || parseHumanDate(md) || '';
        if (!VALID_DATE.test(reviewedDate) || !(reviewedDate >= autoSince)) {
          continue;
        }
        const routePath = `/${group}/${cat.slug}/${page.slug}`;
        if (isCoveredAt(`guide:${filePath}`, reviewedDate)) continue;
        if (isCoveredAt(`route:${routePath}`, reviewedDate)) continue;

        const heading =
          md.match(/^#\s+(.+)$/m)?.[1]?.trim() || page.name || page.slug;
        const intro =
          extractIntroParagraph(md) ||
          exportMeta?.scope ||
          page.description ||
          heading;
        const firstSrcId = (exportMeta?.sources ||
          exportMeta?.sourceIds ||
          [])[0];
        const srcObj = firstSrcId ? sourceById.get(firstSrcId) : null;
        const fallbackSrc = extractFirstHttpsSource(md);

        derived.push({
          id: `auto-guide-${group}-${cat.slug}-${page.slug}`,
          publishedAt: reviewedDate,
          effectiveDate: null,
          category: inferGuideCategory(group, cat.slug, page.slug),
          urgency: 'update',
          autoGenerated: true,
          towns: [],
          title: `Updated guide: ${heading}`,
          cebTitle: `Gi-update nga giya: ${cebLocale.labels?.[heading] || heading}`,
          summary: intro,
          cebSummary: intro,
          to: routePath,
          ctaEn: 'Read updated guide',
          ctaCeb: 'Basaha ang gi-update nga giya',
          sourceName:
            srcObj?.publisher ||
            fallbackSrc?.sourceName ||
            'BetterSiquijor source review',
          sourceUrl:
            srcObj?.url ||
            fallbackSrc?.sourceUrl ||
            'https://github.com/BetterSiquijor/BetterSiquijor',
        });
      }
    }
  }

  // Merge manual curated updates + auto-generated updates, sorted newest-first
  // while keeping manual editorial order within the same date.
  const combined = [...manualData.updates, ...derived]
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const cmp = b.item.publishedAt.localeCompare(a.item.publishedAt);
      return cmp !== 0 ? cmp : a.idx - b.idx;
    })
    .map(entry => {
      const clean = { ...entry.item };
      delete clean.covers;
      return clean;
    });

  const latestReviewed =
    combined
      .map(u => u.publishedAt)
      .sort()
      .at(-1) || manualData.reviewedAt;

  return {
    reviewedAt: latestReviewed,
    autoGeneratedCount: derived.length,
    categories: manualData.categories,
    updates: combined,
  };
}

export async function writeUpdates() {
  const feed = buildUpdatesFeed();
  mkdirSync('data/derived', { recursive: true });
  mkdirSync('public/data', { recursive: true });
  const serialized = await generatedJson(feed);
  writeFileSync('data/derived/updates.json', serialized);
  writeFileSync('public/data/updates.json', serialized);
  console.log(
    `Updates feed: ${feed.updates.length} entries (${feed.autoGeneratedCount} auto-derived from records and guides).`
  );
  return feed;
}
