import { generatedJson } from './lib/generated-json.mjs';
import { writeCommunity } from './lib/community.mjs';
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { writeFacilities } from './lib/facilities.mjs';
import { writeColleges } from './lib/colleges.mjs';
import { writeSchoolDirectory } from './lib/schools.mjs';
import { writeHotlineDirectory } from './lib/hotlines.mjs';
import { writeEducationOsm } from './lib/education-osm.mjs';
import { writeWaterwaysOsm } from './lib/waterways-osm.mjs';
import { writePointsOfInterestOsm } from './lib/points-of-interest-osm.mjs';
import { writeNoahHazards } from './lib/noah-hazards.mjs';
import { writeTyphoonTracks } from './lib/typhoon-tracks.mjs';
import { writeUpdates } from './lib/updates.mjs';
import { writeProsielcoHistory } from './lib/prosielco-history.mjs';
import { writeDataCatalog } from './lib/data-catalog.mjs';
import { salaryCsv } from './lib/salaries.mjs';
import { writeBetterGovExtracts } from './lib/bettergov-extracts.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const write = async (name, value) =>
  writeFileSync(`public/data/${name}`, await generatedJson(value));
mkdirSync('public/data', { recursive: true });
await writeSchoolDirectory();
writeFacilities();
writeColleges();
await writeHotlineDirectory();
writeEducationOsm();
writeWaterwaysOsm();
writePointsOfInterestOsm();
await writeNoahHazards();
await writeTyphoonTracks();
await writeProsielcoHistory();
await writeBetterGovExtracts();
writeCommunity();
await writeUpdates();

// Editable records live under data/. public/data is generated for visitors.
for (const name of [
  'officials',
  'offices',
  'salaries',
  'local-government-pay',
  'community',
  'update-maps',
  'points-of-interest-local',
]) {
  copyFileSync(`data/records/${name}.json`, `public/data/${name}.json`);
}
for (const name of [
  'college-sources',
  'facility-sources',
  'census-sources',
  'officials-sources',
  'financial-sources',
  'salary-sources',
  'service-sources',
  'business-service-sources',
  'citizen-service-sources',
  'community-sources',
]) {
  copyFileSync(`data/sources/${name}.json`, `public/data/${name}.json`);
}

writeFileSync(
  'public/data/salaries.csv',
  salaryCsv(read('data/records/salaries.json'))
);
const census = read('data/records/census.json');
await write('census.json', census);
const csvCell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
const columns = [
  'municipality',
  'barangay',
  'psgc',
  'correspondence_code',
  'classification',
  'population_2024',
  'source_url',
];
const rows = census.municipalities.flatMap(m =>
  m.barangays.map(b => [
    m.name,
    b.name,
    b.psgc,
    b.correspondenceCode,
    b.classification,
    b.population,
    m.sourceUrl,
  ])
);
writeFileSync(
  'public/data/barangays.csv',
  [columns, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') +
    '\r\n'
);

const citizenDetails = read('data/records/citizen-services.json');
let exportedGuideCount = 0;
for (const group of read('data/guide-exports.json').groups) {
  const guides = group.guides.map(guide => {
    const content = readFileSync(guide.path, 'utf8');
    const title = content.match(/^#\s+(.+)$/m)?.[1];
    const detail =
      group.exportFile === 'citizen-service-guides.json'
        ? citizenDetails.guides.find(g => g.id === guide.id)
        : {};
    const result = { ...detail, ...guide, title };
    if (group.exportFile === 'service-guides.json') result.content = content;
    else result.contentMarkdown = content;
    return result;
  });
  exportedGuideCount += guides.length;
  await write(group.exportFile, { ...group.metadata, guides });
}

const financial = read('data/records/financial-records.json');
await write('financial-records.json', financial);
const latestReceipts = financial.records.find(
  r => r.id === 'siquijor-provincial-sre-2025-page1'
);
let receiptPage = `# Provincial cash and receipts, 2025

Explore the provincial government’s opening cash balance, local income, and external receipts for **2025**. These figures come from the first page of **DBM BESF 2027, Table F.10**.

**Reporting year: 2025 · Amounts in million Philippine pesos · Page 1 extract**

## Cash and receipt categories

| Measure | PHP million |
| --- | ---: |
`;
for (const m of latestReceipts.metrics)
  receiptPage += `| ${m.label} | ${m.sourceValue} |\n`;
receiptPage += `
## More provincial financial records

- [Explore the complete 2024 receipts and expenditures statement](/government/transparency/full-disclosure).
- [Search financial measures](/data?dataset=finances).
- [Download financial records (JSON)](/data/financial-records.json).
- [Download the original DBM table (PDF)](${latestReceipts.localDocument}).

## Sources and reference dates

[Department of Budget and Management — BESF 2027, Table F.10](${latestReceipts.sourceUrl}), printed page **586**, Siquijor provincial row. Reviewed **17 November 2026**.

The first page is headed **2025**. Its continuation page is headed **2024 (Continuation)**. This page reproduces only the 24 values on the explicitly labelled 2025 page. The continuation’s overall receipts, expenditures, and ending balances have not been combined with this extract. This preserves the publisher’s date discrepancy without guessing a correction.

The publication year **2027** is distinct from the **2025** financial reporting period. These figures are not an approved 2027 provincial budget. Source values are rounded to two decimal places in million pesos.
`;
writeFileSync('content/government/transparency/receipts-2025.md', receiptPage);

// This import produces the catalogue from the same canonical source registers.
await import('./update-source-catalogue.mjs');
await writeDataCatalog();
console.log(
  `Generated record downloads, barangay CSV, and ${exportedGuideCount} guide exports from canonical files.`
);
