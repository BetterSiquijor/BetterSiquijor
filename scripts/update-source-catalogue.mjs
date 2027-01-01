import { generatedJson } from './lib/generated-json.mjs';
import fs from 'node:fs';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const records = [];
const add = (entry, local) =>
  records.push({ ...entry, localPage: entry.localPage || local });
for (const [file, local] of [
  ['college-sources.json', '/services/education/colleges'],
  ['facility-sources.json', '/services/health/hospitals'],
  ['census-sources.json', '/data?dataset=barangays'],
  ['officials-sources.json', '/government/departments/provincial-officials'],
  ['financial-sources.json', '/government/transparency'],
  ['salary-sources.json', '/data?dataset=salaries'],
  ['service-sources.json', '/services'],
  ['business-service-sources.json', '/services/business'],
  ['citizen-service-sources.json', '/services/citizen-services'],
  ['community-sources.json', '/services'],
  ['bettergov-sources.json', '/data'],
]) {
  for (const source of read('data/sources/' + file).sources) add(source, local);
}
for (const source of read('data/records/offices.json').sources) {
  add(source, '/government/departments/office-directory');
}
const byUrl = new Map();
for (const r of records) {
  const url = new URL(r.url).href;
  const entry = {
    id: r.id,
    name: r.name || r.title,
    publisher: r.publisher || new URL(url).hostname,
    url,
    sourceDate:
      r.sourceDate ||
      r.asOf ||
      r.publicationDate ||
      r.recordPeriod ||
      (r.sourceYear ? String(r.sourceYear) : null),
    reviewed: r.reviewed || r.reviewedAt || r.retrievedAt || '2026-11-17',
    coverage: r.coverage || r.title,
    sourceType: r.sourceType || 'primary-government',
    localPages: [r.localPage],
    localDocument: r.localDocument || null,
  };
  if (byUrl.has(url)) {
    const old = byUrl.get(url);
    old.localPages = [...new Set([...old.localPages, r.localPage])];
    if (!old.localDocument && entry.localDocument)
      old.localDocument = entry.localDocument;
  } else byUrl.set(url, entry);
}
const sources = [...byUrl.values()];
const catalogueReviewed = sources
  .map(s => s.reviewed)
  .filter(Boolean)
  .sort()
  .at(-1);
const catalogueReviewLabel = new Intl.DateTimeFormat('en-PH', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(catalogueReviewed));
fs.writeFileSync(
  'public/data/source-catalogue.json',
  await generatedJson({
    reviewed: catalogueReviewed,
    sourceCount: sources.length,
    sources,
  })
);
const csvCell = s => '"' + String(s ?? '').replaceAll('"', '""') + '"';
const headers = [
  'publisher',
  'title',
  'url',
  'source_date',
  'reviewed',
  'local_pages',
  'local_document',
];
const rows = sources.map(s => [
  s.publisher,
  s.name,
  s.url,
  s.sourceDate,
  s.reviewed,
  s.localPages.join(';'),
  s.localDocument,
]);
fs.writeFileSync(
  'public/data/source-catalogue.csv',
  [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') +
    '\r\n'
);
const officeCount = read('data/records/offices.json').offices.length;
const schoolCount = read('data/derived/schools.json').metadata.uniqueSchools;
const facilityCount = read('data/records/facilities.json').facilities.length;
const waterwayCount = read(
  'data/derived/waterways-osm.json'
).metadata.featureCount.toLocaleString('en-PH');
const poiMeta = read('data/derived/points-of-interest-osm.json').metadata;
const poiOsmCount = (
  poiMeta.osmFeatureCount ?? poiMeta.featureCount
).toLocaleString('en-PH');
const poiLocalCount = poiMeta.localFeatureCount ?? 0;
const typhoonStats = read('data/derived/typhoon-tracks.json').stats;
const updateCount = read('data/derived/updates.json').updates.length;
let md = `# Sources and downloads\n\nFind the government and institutional publications behind Siquijor’s service guides and local directories. Browse the complete [Open Data & Local Records hub](/data), download datasets below, or choose a topic to explore.\n\n## Download the information\n\n- [Complete Open Data catalog manifest (JSON)](/data/data-catalog.json).\n- [All 134 barangay records (CSV)](/data/barangays.csv) and [full census JSON](/data/census.json).\n- [Administrative boundaries (GeoJSON): Province](/data/siquijor-province-boundary.geojson), [6 municipalities](/data/siquijor-municipalities.geojson), and [134 barangays](/data/siquijor-barangays.geojson).\n- [Self-contained Siquijor OSM offline vector tiles (PMTiles)](/data/siquijor-osm-vector.pmtiles) and [manifest (JSON)](/data/siquijor-osm-vector-manifest.json).\n- [71 officials (JSON)](/data/officials.json) and [officials sources (JSON)](/data/officials-sources.json).\n- [${officeCount} office contacts (JSON)](/data/offices.json).\n- [${schoolCount} DepEd schools (JSON)](/data/schools.json) and [CSV](/data/schools.csv).\n- [Colleges (JSON)](/data/colleges.json) and [CSV](/data/colleges.csv).\n- [Education facilities map data (OpenStreetMap GeoJSON)](/data/education-facilities-osm.geojson) and [named facilities CSV](/data/education-facilities-osm.csv).\n- [${facilityCount} hospitals & police facilities (JSON)](/data/facilities.json) and [CSV](/data/facilities.csv).\n- [HOTOSM supplemental layers (GeoJSON / CSV): health facilities](/data/health-facilities-osm.geojson) ([CSV](/data/health-facilities-osm.csv)), [financial services](/data/financial-services-osm.geojson) ([CSV](/data/financial-services-osm.csv)), [cultural places](/data/cultural-places-osm.geojson) ([CSV](/data/cultural-places-osm.csv)), [sea ports](/data/sea-ports-osm.geojson) ([CSV](/data/sea-ports-osm.csv)), [airports](/data/airports-osm.geojson) ([CSV](/data/airports-osm.csv)), and [critical facilities (JSON)](/data/critical-facilities.json) ([CSV](/data/critical-facilities.csv)).\n- [Emergency and disaster hotlines (JSON)](/data/emergency-hotlines.json) and [CSV](/data/emergency-hotlines.csv).\n- [Project NOAH Siquijor hazard vector tiles (PMTiles)](/data/siquijor-noah-hazards.pmtiles), [hazard area summary (JSON)](/data/noah-hazards-summary.json), [facility & school screening table (CSV)](/data/noah-facility-exposure.csv), and [OSM building exposure analytics (JSON)](/data/noah-building-exposure.json) / [CSV](/data/noah-building-exposure.csv).\n- [Historical typhoon tracks, 1884–2026 (${typhoonStats.totalVisayasCorridor} Visayas corridor / ${typhoonStats.within100km} within 100 km of Siquijor): GeoJSON](/data/typhoon-tracks-visayas.geojson), [summary CSV](/data/typhoon-tracks-summary.csv), [Siquijor ≤100 km JSON](/data/typhoon-tracks-siquijor-100km.json), [summary JSON](/data/typhoon-tracks-summary.json), and [compact track fixes JSON](/data/typhoon-tracks-points.json).\n- [Points of interest (${poiOsmCount} OSM features, GeoJSON)](/data/points-of-interest-osm.geojson), [OSM CSV](/data/points-of-interest-osm.csv), and [local community overlay (${poiLocalCount} ${poiLocalCount === 1 ? 'place' : 'places'}, JSON)](/data/points-of-interest-local.json).\n- [Waterways & water bodies (${waterwayCount} OSM features, GeoJSON)](/data/waterways-osm.geojson) and [CSV](/data/waterways-osm.csv).\n- [PROSIELCO 2023–2026 power outage & advisory history (JSON)](/data/prosielco-history.json), [spreadsheet (CSV)](/data/prosielco-history.csv), and [monthly summary (JSON)](/data/prosielco-history-summary.json).\n- [Provincial financial records (JSON)](/data/financial-records.json) and [financial sources (JSON)](/data/financial-sources.json).\n- [COA Annual Financial Reports, 2002–2025 (JSON)](/data/coa-audits.json), [LGU financials (CSV)](/data/coa-lgu-financials.csv), [audit opinions (CSV)](/data/coa-audit-opinions.csv), and [audit findings (CSV)](/data/coa-audit-findings.csv).\n- [DPWH infrastructure & flood control projects, 2016–2025 (JSON)](/data/dpwh-projects.json), [GeoJSON](/data/dpwh-projects.geojson), and [CSV](/data/dpwh-projects.csv).\n- [PhilGEPS procurement summary (JSON)](/data/procurement-summary.json), [contract awards (JSON)](/data/procurement-awards.json), and [CSV](/data/procurement-awards.csv).\n- [BIR real property zonal values — RDO 79 (JSON)](/data/zonal-values.json), [CSV](/data/zonal-values.csv), and [BIR regional tax collections — Negros Oriental & Siquijor (JSON)](/data/bir-collections.json) / [CSV](/data/bir-collections.csv).\n- [Siquijor elections archive, 2001–2025 (JSON)](/data/elections.json), [winners (CSV)](/data/election-winners.csv), [local votes (CSV)](/data/election-votes.csv), and [Siquijor bills in Congress (JSON)](/data/congress-bills.json) / [CSV](/data/congress-bills.csv).\n- [Salaries and allowances](/data?dataset=salaries) ([province and municipalities](/data/local-government-pay.json), [individual CSV](/data/salaries.csv), [itemized JSON](/data/salaries.json), [sources](/data/salary-sources.json)).\n- [Community directories (JSON)](/data/community.json) and [their sources](/data/community-sources.json).\n- [${updateCount} verified updates & advisories (JSON)](/data/updates.json) and [mapped locations & detours (JSON)](/data/update-maps.json).\n- [Service guides (JSON)](/data/service-guides.json), [business guides (JSON)](/data/business-service-guides.json), and [citizen guides (JSON)](/data/citizen-service-guides.json).\n- [BetterGov.ph integrated source register (JSON)](/data/bettergov-sources.json), [full source catalogue (JSON)](/data/source-catalogue.json), and [CSV](/data/source-catalogue.csv).\n\n## Source register\n\n| Publisher | Original source | Explore |\n| --- | --- | --- |\n`;
for (const s of sources)
  md += `| ${s.publisher.replaceAll('|', '/')} | [${s.name.replaceAll('|', '/')}](${s.url}) | [View information](${s.localPages[0]}) |\n`;
md += `\n## Dates and attribution\n\nCatalogue review: **${catalogueReviewLabel}**. The underlying records retain their census year, directory edition, financial year, publication date, and source status. PSA data is licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); its published names and values have been reformatted as local tables and downloads. Source documents retain their original attribution.\n`;
fs.writeFileSync('content/government/sources/catalogue.md', md);
console.log(
  `Updated ${sources.length} source citations, local page references, and JSON/CSV exports.`
);
