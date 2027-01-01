import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { generatedJson } from './generated-json.mjs';

const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));
const fmt = n => n.toLocaleString('en-PH');

function fileSize(href) {
  if (href === '/data/data-catalog.json') return null;
  return statSync('public' + href).size;
}

function maxDate(dates) {
  return (
    dates
      .filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort()
      .at(-1) || null
  );
}

function sourceMaxDate(registerPath) {
  const reg = readJSON(registerPath);
  return maxDate(
    (reg.sources || []).map(s => s.reviewed || s.reviewedAt || s.retrievedAt)
  );
}

function countCsvRows(path) {
  const lines = readFileSync(path, 'utf8').trim().split(/\r?\n/);
  return Math.max(0, lines.length - 1);
}

function download(href, format, labelEn, labelCeb, kind = 'primary') {
  return {
    href,
    format,
    labelEn,
    labelCeb,
    sizeBytes: fileSize(href),
    kind,
  };
}

export const DATA_CATEGORIES = [
  {
    id: 'governance',
    en: 'Governance, Census & Finance',
    ceb: 'Gobyerno, Sensus ug Panalapi',
  },
  {
    id: 'power-transit',
    en: 'Power, Transit & Advisories',
    ceb: 'Kuryente, Biyahe ug Pahibalo',
  },
  {
    id: 'safety-health',
    en: 'Health, Safety & Hazards',
    ceb: 'Panglawas, Kaluwasan ug Peligro',
  },
  {
    id: 'education',
    en: 'Schools & Higher Education',
    ceb: 'Mga Eskwelahan ug Kolehiyo',
  },
  {
    id: 'maps-geo',
    en: 'Maps & OpenStreetMap Data',
    ceb: 'Mga Mapa ug Datos sa OpenStreetMap',
  },
  {
    id: 'community-guides',
    en: 'Community, Guides & Sources',
    ceb: 'Komunidad, Giya ug Tinubdan',
  },
];

export async function writeDataCatalog() {
  const census = readJSON('data/records/census.json');
  const officials = readJSON('data/records/officials.json');
  const offices = readJSON('data/records/offices.json');
  const finances = readJSON('data/records/financial-records.json');
  const salaries = readJSON('data/records/salaries.json');
  const localPay = readJSON('data/records/local-government-pay.json');
  const prosielcoSummary = readJSON(
    'data/derived/prosielco-history-summary.json'
  );
  const community = readJSON('data/records/community.json');
  const updates = readJSON('data/derived/updates.json');
  const updateMaps = readJSON('data/records/update-maps.json');
  const hotlines = readJSON('data/derived/hotlines.json');
  const facilities = readJSON('data/records/facilities.json');
  const facilityOsm = readJSON('data/records/facility-osm.json');
  const noah = readJSON('data/derived/noah-hazards.json');
  const typhoons = readJSON('data/derived/typhoon-tracks.json');
  const schools = readJSON('data/derived/schools.json');
  const colleges = readJSON('data/records/colleges.json');
  const educationOsm = readJSON('data/derived/education-osm.json');
  const waterwaysOsm = readJSON('data/derived/waterways-osm.json');
  const poiOsm = readJSON('data/derived/points-of-interest-osm.json');
  const guideExports = readJSON('data/guide-exports.json');
  const sourceCatalogue = readJSON('public/data/source-catalogue.json');
  const boundariesSummary = readJSON('data/derived/boundaries-summary.json');
  const osmVectorManifest = readJSON(
    'data/geo/siquijor_osm_vector_manifest.json'
  );
  const osmLayers = readJSON('data/derived/osm-layers.json');
  const bldgExposure = readJSON('data/hazards/siquijor_building_exposure.json');
  const coaAudits = readJSON('data/records/coa-audits.json');
  const dpwhSummary = readJSON('data/derived/dpwh-summary.json');
  const zonalSummary = readJSON('data/derived/zonal-summary.json');
  const birCollections = readJSON('data/records/bir-collections.json');
  const procSummary = readJSON('data/records/procurement-summary.json');
  const elections = readJSON('data/records/elections.json');
  const congressBills = readJSON('data/records/congress-bills.json');

  const sre2024 = finances.records.find(
    r => r.recordType === 'statement-of-receipts-and-expenditures'
  );
  const sre2025 = finances.records.find(
    r => r.id === 'siquijor-provincial-sre-2025-page1'
  );
  const procurementCount = finances.records.filter(
    r => r.recordType === 'procurement-notice'
  ).length;
  const auditCount = finances.records.filter(
    r => r.recordType === 'audit-catalogue-entry'
  ).length;

  const hotlineRows = countCsvRows('public/data/emergency-hotlines.csv');
  const facilityOsmCount = Object.keys(facilityOsm.byId || {}).length;
  const hospitalCount = facilities.metadata?.hospitals ?? 2;
  const policeCount =
    (facilities.metadata?.municipalPoliceStations ?? 6) +
    (facilities.metadata?.provincialPoliceOffices ?? 1);

  const listingEntries = Object.entries(community.listings);
  const totalCommunityListings = listingEntries.reduce(
    (sum, [, items]) => sum + items.length,
    0
  );
  const communityReviewed = sourceMaxDate(
    'data/sources/community-sources.json'
  );
  const officialsReviewed = maxDate([
    officials.reviewedAt,
    sourceMaxDate('data/sources/officials-sources.json'),
  ]);
  const salaryReviewed = sourceMaxDate('data/sources/salary-sources.json');
  const serviceGuidesReviewed = maxDate([
    sourceMaxDate('data/sources/service-sources.json'),
    sourceMaxDate('data/sources/business-service-sources.json'),
    sourceMaxDate('data/sources/citizen-service-sources.json'),
  ]);

  const serviceGuidesGroup = guideExports.groups.find(
    g => g.exportFile === 'service-guides.json'
  );
  const businessGuidesGroup = guideExports.groups.find(
    g => g.exportFile === 'business-service-guides.json'
  );
  const citizenGuidesGroup = guideExports.groups.find(
    g => g.exportFile === 'citizen-service-guides.json'
  );
  const totalExportedGuides = guideExports.groups.reduce(
    (sum, g) => sum + g.guides.length,
    0
  );

  const latestUpdateDate = maxDate([
    updates.reviewedAt,
    ...(updates.updates || []).map(u => u.publishedAt),
  ]);
  const powerYears = [
    ...new Set((community.power.months || []).map(m => m.month.slice(0, 4))),
  ].sort();

  const datasets = [
    {
      id: 'barangays',
      category: 'governance',
      inlineDataset: 'barangays',
      titleEn: 'Barangays & 2024 Population Census',
      titleCeb: 'Mga Barangay ug Sensus sa Populasyon (2024)',
      summaryEn:
        'All 134 barangays across Siquijor’s six municipalities with official PSA 10-digit PSGC codes, urban/rural classifications, and 2024 POPCEN population counts.',
      summaryCeb:
        'Tanang 134 ka barangay sa unom ka lungsod sa Siquijor lakip ang opisyal nga 10-digit PSGC code, klasipikasyon nga urban/rural, ug populasyon sa 2024 POPCEN.',
      metricsEn: `${fmt(census.province.barangayCount)} barangays · ${census.province.municipalityCount} municipalities · ${fmt(census.province.population)} residents`,
      metricsCeb: `${fmt(census.province.barangayCount)} ka barangay · ${census.province.municipalityCount} ka lungsod · ${fmt(census.province.population)} ka lumulupyo`,
      recordCount: census.province.barangayCount,
      periodEn: '2024 POPCEN (1 Jul 2024) · PSGC 31 Jul 2025',
      periodCeb: '2024 POPCEN (1 Hul 2024) · PSGC 31 Hul 2025',
      reviewedAt: census.metadata.retrievedOn,
      publisher: census.metadata.publisher,
      license: census.metadata.license,
      viewer: {
        path: '/data?dataset=barangays',
        labelEn: 'Explore barangay table',
        labelCeb: 'Tan-awa ang talaan sa barangay',
      },
      relatedLinks: [
        {
          path: '/barangays',
          labelEn: 'Barangay Lookup Hub',
          labelCeb: 'Pangita og barangay',
        },
        {
          path: '/government/municipalities/compare',
          labelEn: 'Compare municipalities',
          labelCeb: 'Itandi ang mga lungsod',
        },
      ],
      downloads: [
        download(
          '/data/barangays.csv',
          'CSV',
          'Barangays CSV',
          'Mga barangay (CSV)'
        ),
        download(
          '/data/census.json',
          'JSON',
          'Full census JSON',
          'Sensus (JSON)'
        ),
        download(
          '/data/census-sources.json',
          'JSON',
          'Census sources JSON',
          'Tinubdan sa sensus (JSON)',
          'source'
        ),
      ],
      keywords: [
        'barangay',
        'census',
        'population',
        'populasyon',
        'psgc',
        'psa',
        'popcen',
        'municipality',
        'lungsod',
        'urban',
        'rural',
      ],
    },
    {
      id: 'officials',
      category: 'governance',
      inlineDataset: 'officials',
      titleEn: 'Provincial & Municipal Elected Officials',
      titleCeb: 'Mga Napiling Opisyal sa Probinsya ug Lungsod',
      summaryEn:
        'Dated roster of Siquijor’s provincial leadership, lone-district House representative, and all six municipal mayors, vice mayors, and councilors for the 2025–2028 term, plus historical ordinance signatory records.',
      summaryCeb:
        'Lista sa mga opisyal sa probinsya, representante sa Kongreso, ug mga mayor, bise mayor, ug konsehal sa unom ka lungsod para sa termino 2025–2028, lakip ang mga kanhing rekord sa ordinansa.',
      metricsEn: `${officials.officials.length} elected officials (2025–2028) · ${(officials.historicalRecords || []).length} historical record`,
      metricsCeb: `${officials.officials.length} ka napiling opisyal (2025–2028) · ${(officials.historicalRecords || []).length} ka kanhing rekord`,
      recordCount: officials.officials.length,
      periodEn: '2025–2028 term · DILG Feb 2026 & DBM 2026',
      periodCeb: 'Termino 2025–2028 · DILG Peb 2026 ug DBM 2026',
      reviewedAt: officialsReviewed,
      publisher: 'DILG & DBM',
      license: null,
      viewer: {
        path: '/data?dataset=officials',
        labelEn: 'Explore officials table',
        labelCeb: 'Tan-awa ang talaan sa opisyal',
      },
      relatedLinks: [
        {
          path: '/government/departments/provincial-officials',
          labelEn: 'Officials & source notes',
          labelCeb: 'Mga opisyal ug tinubdan',
        },
        {
          path: '/government/departments/barangay-officials',
          labelEn: `Barangay Officials (${community.listings['barangay-officials'].length})`,
          labelCeb: `Mga opisyal sa barangay (${community.listings['barangay-officials'].length})`,
        },
      ],
      downloads: [
        download(
          '/data/officials.json',
          'JSON',
          'Officials JSON',
          'Mga opisyal (JSON)'
        ),
        download(
          '/data/officials-sources.json',
          'JSON',
          'Officials sources JSON',
          'Tinubdan sa opisyal (JSON)',
          'source'
        ),
      ],
      keywords: [
        'officials',
        'opisyal',
        'governor',
        'mayor',
        'vice mayor',
        'councilor',
        'konsehal',
        'sanggunian',
        'dilg',
        'elected',
      ],
    },
    {
      id: 'offices',
      category: 'governance',
      inlineDataset: 'offices',
      titleEn: 'Government Office Contacts Directory',
      titleCeb: 'Kontak sa mga Opisina sa Gobyerno',
      summaryEn:
        'Published addresses, telephone numbers, emails, office hours, and official pages for provincial offices, municipal halls, Provincial Health Office - Siquijor, DepEd Division, and PhilHealth.',
      summaryCeb:
        'Gipublikar nga adres, numero sa telepono, email, oras sa opisina, ug opisyal nga panid sa mga opisina sa probinsya, munisipyo, Provincial Health Office - Siquijor, DepEd, ug PhilHealth.',
      metricsEn: `${offices.offices.length} published government offices`,
      metricsCeb: `${offices.offices.length} ka opisina sa gobyerno`,
      recordCount: offices.offices.length,
      periodEn: 'Published office directories & direct confirmations',
      periodCeb: 'Mga direktoryo ug direktang kumpirmasyon',
      reviewedAt: offices.reviewedAt,
      publisher: 'Provincial Gov., LGUs, PHO, DepEd, PhilHealth, DILG & DBM',
      license: null,
      viewer: {
        path: '/data?dataset=offices',
        labelEn: 'Explore offices table',
        labelCeb: 'Tan-awa ang talaan sa opisina',
      },
      relatedLinks: [
        {
          path: '/government/departments/office-directory',
          labelEn: 'Office details & source dates',
          labelCeb: 'Detalye ug petsa sa opisina',
        },
      ],
      downloads: [
        download(
          '/data/offices.json',
          'JSON',
          'Offices JSON',
          'Mga opisina (JSON)'
        ),
      ],
      keywords: [
        'office',
        'offices',
        'opisina',
        'contact',
        'kontak',
        'phone',
        'email',
        'capitol',
        'municipal hall',
        'provincial health office',
        'pho',
        'philhealth',
      ],
    },
    {
      id: 'finances',
      category: 'governance',
      inlineDataset: 'finances',
      titleEn: 'Provincial Financial Records, Procurement & Audits',
      titleCeb: 'Rekord sa Panalapi, Subasta ug Audit sa Probinsya',
      summaryEn:
        'Provincial Government of Siquijor FY 2024 complete Statement of Receipts & Expenditures (50 measures), FY 2025 page-1 cash & receipts extract (24 measures), PhilGEPS procurement notices, and COA 2022 audit catalogue entry.',
      summaryCeb:
        'Kompletong taho sa kita ug gasto sa Probinsya sa Siquijor alang sa FY 2024 (50 ka sukdanan), FY 2025 page-1 extract (24 ka sukdanan), mga pahibalo sa subasta sa PhilGEPS, ug katalogo sa audit sa COA 2022.',
      metricsEn: `${finances.records.length} records · ${(sre2024?.metrics?.length ?? 50) + (sre2025?.metrics?.length ?? 24)} SRE measures · ${procurementCount} PhilGEPS notices · ${auditCount} COA audit entry`,
      metricsCeb: `${finances.records.length} ka rekord · ${(sre2024?.metrics?.length ?? 50) + (sre2025?.metrics?.length ?? 24)} ka sukdanan sa SRE · ${procurementCount} ka subasta sa PhilGEPS · ${auditCount} ka rekord sa COA`,
      recordCount: finances.records.length,
      periodEn: 'FY 2022–2026 (DBM BESF 2026 & 2027, PhilGEPS, COA)',
      periodCeb: 'FY 2022–2026 (DBM BESF 2026 ug 2027, PhilGEPS, COA)',
      reviewedAt: finances.metadata.reviewed,
      publisher: 'DBM, DOF–BLGF, PhilGEPS & COA',
      license: null,
      viewer: {
        path: '/data?dataset=finances',
        labelEn: 'Explore financial records',
        labelCeb: 'Tan-awa ang rekord sa panalapi',
      },
      relatedLinks: [
        {
          path: '/government/transparency/receipts-2025',
          labelEn: '2025 receipts extract',
          labelCeb: 'Mga nadawat sa 2025',
        },
        {
          path: '/government/transparency/procurement',
          labelEn: 'Procurement notices',
          labelCeb: 'Mga pahibalo sa pagpamalit',
        },
        {
          path: '/government/transparency',
          labelEn: 'Transparency hub',
          labelCeb: 'Publikong rekord',
        },
      ],
      downloads: [
        download(
          '/data/financial-records.json',
          'JSON',
          'Financial records JSON',
          'Rekord sa panalapi (JSON)'
        ),
        download(
          '/data/financial-sources.json',
          'JSON',
          'Financial sources JSON',
          'Tinubdan sa panalapi (JSON)',
          'source'
        ),
        download(
          '/documents/siquijor-finance-sre-2024-dbm-besf2026-f10.pdf',
          'PDF',
          'FY 2024 SRE PDF',
          'FY 2024 SRE (PDF)',
          'source'
        ),
        download(
          '/documents/siquijor-finance-sre-2025-receipts-dbm-besf2027-f10.pdf',
          'PDF',
          'FY 2025 Page 1 PDF',
          'FY 2025 Panid 1 (PDF)',
          'source'
        ),
      ],
      keywords: [
        'finance',
        'financial',
        'panalapi',
        'budget',
        'badyet',
        'receipts',
        'expenditures',
        'kita',
        'gasto',
        'procurement',
        'philgeps',
        'coa',
        'audit',
        'dbm',
        'besf',
        'nta',
      ],
    },
    {
      id: 'salaries',
      category: 'governance',
      inlineDataset: 'salaries',
      titleEn: 'Salaries, Allowances & Local Government Pay',
      titleCeb: 'Mga Sweldo, Allowance ug Iskedyul sa LGU',
      summaryEn:
        'DBM Local Budget Circular 172 monthly basic pay schedules for Siquijor Province and all 6 municipalities, 2002–2007 COA LGU Personal Services totals, and itemized COA ROSA compensation records for Siquijor State College and Metro Siquijor Water District.',
      summaryCeb:
        'Mga iskedyul sa binuwan nga sweldo gikan sa DBM LBC 172 alang sa probinsya ug 6 ka lungsod, kanhing gasto sa Personal Services sa COA (2002–2007), ug indibidwal nga rekord sa COA ROSA alang sa SSC ug MSWD.',
      metricsEn: `${localPay.governments.length} LGU schedules (${localPay.scheduleYear}) · ${fmt(salaries.records.length)} individual COA ROSA records (${salaries.period})`,
      metricsCeb: `${localPay.governments.length} ka iskedyul sa LGU (${localPay.scheduleYear}) · ${fmt(salaries.records.length)} ka rekord sa COA ROSA (${salaries.period})`,
      recordCount: salaries.records.length,
      periodEn: `2026 DBM LBC 172 · 2002–2007 LGU PS · ${salaries.period} COA ROSA`,
      periodCeb: `2026 DBM LBC 172 · 2002–2007 LGU PS · ${salaries.period} COA ROSA`,
      reviewedAt: salaryReviewed,
      publisher: 'DBM, DOF, COA & BetterGov.ph (Datasets 44 & 45)',
      license: 'CC0 1.0 (BetterGov COA ROSA)',
      viewer: {
        path: '/data?dataset=salaries',
        labelEn: 'Explore salaries & schedules',
        labelCeb: 'Tan-awa ang mga sweldo',
      },
      relatedLinks: [
        {
          path: '/data?dataset=salaries&view=reported',
          labelEn: `Individual COA records (${fmt(salaries.records.length)})`,
          labelCeb: `Rekord sa COA matag tawo (${fmt(salaries.records.length)})`,
        },
        {
          path: '/government/transparency/salaries',
          labelEn: 'How to read salary records',
          labelCeb: 'Giunsa pagbasa ang sweldo',
        },
      ],
      downloads: [
        download(
          '/data/local-government-pay.json',
          'JSON',
          'LGU salary schedules JSON',
          'Iskedyul sa LGU (JSON)'
        ),
        download('/data/salaries.csv', 'CSV', 'COA ROSA CSV', 'COA ROSA (CSV)'),
        download(
          '/data/salaries.json',
          'JSON',
          'COA ROSA itemized JSON',
          'COA ROSA may detalye (JSON)'
        ),
        download(
          '/data/salary-sources.json',
          'JSON',
          'Salary sources JSON',
          'Tinubdan sa sweldo (JSON)',
          'source'
        ),
      ],
      keywords: [
        'salary',
        'salaries',
        'sweldo',
        'suweldo',
        'allowance',
        'pay',
        'coa',
        'rosa',
        'dbm',
        'lbc 172',
        'bettergov',
        'ssc',
        'mswd',
      ],
    },
    {
      id: 'prosielco-history',
      category: 'power-transit',
      titleEn: 'PROSIELCO Power Outage & Advisory Archive (2023–2026)',
      titleCeb: 'Arkibo sa Brownout ug Pahibalo sa PROSIELCO (2023–2026)',
      summaryEn:
        'Three-year operational archive of PROSIELCO power interruptions, supply shortages, emergency outages, billing advisories, and power supply milestones across Siquijor, classified by cause, feeder, substation, and municipality.',
      summaryCeb:
        'Tulo ka tuig nga arkibo sa mga brownout, kakulang sa suplay, emergency outage, ug pahibalo sa bayranan gikan sa PROSIELCO sa tibuok Siquijor, gihan-ay sumala sa hinungdan, feeder, ug lungsod.',
      metricsEn: `${fmt(prosielcoSummary.totals.total)} notices · ${fmt(prosielcoSummary.totals.outages)} outages (${prosielcoSummary.totals.scheduled} scheduled, ${prosielcoSummary.totals.supply} supply, ${prosielcoSummary.totals.unscheduled} unscheduled, ${prosielcoSummary.totals.emergency} emergency)`,
      metricsCeb: `${fmt(prosielcoSummary.totals.total)} ka pahibalo · ${fmt(prosielcoSummary.totals.outages)} ka brownout (${prosielcoSummary.totals.scheduled} eskedyul, ${prosielcoSummary.totals.supply} suplay, ${prosielcoSummary.totals.unscheduled} kalit, ${prosielcoSummary.totals.emergency} emerhensiya)`,
      recordCount: prosielcoSummary.totals.total,
      periodEn: `${prosielcoSummary.metadata.dateRange.start} to ${prosielcoSummary.metadata.dateRange.end}`,
      periodCeb: `${prosielcoSummary.metadata.dateRange.start} hangtod ${prosielcoSummary.metadata.dateRange.end}`,
      reviewedAt: prosielcoSummary.metadata.reviewedAt,
      publisher: 'PROSIELCO',
      license: null,
      viewer: {
        path: '/services/citizen-services/brownouts',
        labelEn: 'Open Brownout Tracker & Archive',
        labelCeb: 'Ablihi ang Brownout Tracker',
      },
      relatedLinks: [
        {
          path: '/services/citizen-services/utilities',
          labelEn: 'Electricity & billing guide',
          labelCeb: 'Giya sa kuryente ug bayranan',
        },
      ],
      downloads: [
        download(
          '/data/prosielco-history.csv',
          'CSV',
          'Outage archive CSV',
          'Arkibo sa brownout (CSV)'
        ),
        download(
          '/data/prosielco-history.json',
          'JSON',
          'Full archive JSON',
          'Kompletong arkibo (JSON)'
        ),
        download(
          '/data/prosielco-history-summary.json',
          'JSON',
          'Monthly analytics summary JSON',
          'Sumada matag bulan (JSON)',
          'source'
        ),
      ],
      keywords: [
        'prosielco',
        'power',
        'brownout',
        'blackout',
        'outage',
        'kuryente',
        'electricity',
        'feeder',
        'substation',
        'sipcor',
        'tpi',
        'isla dilaab',
      ],
    },
    {
      id: 'power-and-ferries',
      category: 'power-transit',
      titleEn: 'Monthly Power Rates, Active Outages, Ferries & Rolling Cargo',
      titleCeb: 'Binulan nga Presyo sa Kuryente, Barko ug Rolling Cargo',
      summaryEn:
        'Structured monthly PROSIELCO electricity rate sheets and generation breakdowns (2024 & 2026), recent power interruption notices, island ferry & Ceres bus+RoRo sailings, Coast Guard sea travel advisories, and Lite Ferry Ten rolling cargo tariffs.',
      summaryCeb:
        'Binulan nga taripa sa kuryente ug generation charge sa PROSIELCO (2024 ug 2026), pinakabag-ong pahibalo sa brownout, iskedyul sa barko ug Ceres bus+RoRo, pahibalo sa Coast Guard sa biyahe sa dagat, ug taripa sa rolling cargo sa Lite Ferry Ten.',
      metricsEn: `${community.power.months.length} monthly rate sheets (${powerYears.join(' & ')}) · ${community.power.notices.length} power notices · ${community.ferries.length} ferry/bus sailings · ${(community.ferryAdvisories || []).length} sea travel ${(community.ferryAdvisories || []).length === 1 ? 'advisory' : 'advisories'} · ${(community.rollingCargo || []).length} rolling cargo tariff`,
      metricsCeb: `${community.power.months.length} ka binulan nga taripa (${powerYears.join(' ug ')}) · ${community.power.notices.length} ka pahibalo sa brownout · ${community.ferries.length} ka biyahe sa barko/bus · ${(community.ferryAdvisories || []).length} ka pahibalo sa dagat · ${(community.rollingCargo || []).length} ka taripa sa rolling cargo`,
      recordCount:
        community.power.months.length +
        community.power.notices.length +
        community.ferries.length +
        (community.ferryAdvisories || []).length,
      periodEn: `${powerYears.join(' & ')} rates · Dec 2026–Jan 2027 schedules`,
      periodCeb: `Taripa sa ${powerYears.join(' ug ')} · Iskedyul Dis 2026–Ene 2027`,
      reviewedAt: communityReviewed,
      publisher:
        'PROSIELCO, Coast Guard Station Siquijor, Port of Siquijor, Lite Shipping, OceanJet, Montenegro, Aleson, HS Star Marine & Ceres Liner',
      license: null,
      viewer: {
        path: '/services/tourism/ferries',
        labelEn: 'Open Ferry Finder',
        labelCeb: 'Ablihi ang Ferry Finder',
      },
      relatedLinks: [
        {
          path: '/services/citizen-services/brownouts',
          labelEn: 'Compare PROSIELCO rates',
          labelCeb: 'Itandi ang presyo sa PROSIELCO',
        },
        {
          path: '/services/tourism/ports-and-ferries',
          labelEn: 'Ports & sea travel guide',
          labelCeb: 'Mga pantalan ug biyahe sa dagat',
        },
      ],
      downloads: [
        download(
          '/data/community.json',
          'JSON',
          'Community & schedules JSON',
          'Datos sa komunidad ug iskedyul (JSON)'
        ),
        download(
          '/data/community-sources.json',
          'JSON',
          'Community sources JSON',
          'Mga tinubdan sa komunidad (JSON)',
          'source'
        ),
      ],
      keywords: [
        'ferry',
        'ferries',
        'barko',
        'port',
        'pantalan',
        'port of siquijor',
        'lite ferry',
        'oceanjet',
        'montenegro',
        'aleson',
        'hs star marine',
        'anika star',
        'ceres',
        'roro',
        'rolling cargo',
        'kwh',
        'rate',
        'prosielco',
        'larena',
        'dumaguete',
        'cebu',
        'bohol',
      ],
    },
    {
      id: 'updates',
      category: 'power-transit',
      titleEn: 'Updates, Public Advisories & Detour Map Data',
      titleCeb: 'Mga Balita, Pahibalo ug Datos sa Mapa sa Detour',
      summaryEn:
        'Bilingual feed of verified Siquijor advisories—road and bridge closures (including Dumanhog Bridge detour routes), PROSIELCO notices, ferry schedules, rice redemption, holidays, and local ordinances—plus mapped coordinates.',
      summaryCeb:
        'Pinakabag-ong mga balita ug pahibalo sa Siquijor—sirado nga dalan ug tulay (lakip ang detour sa Dumanhog Bridge), brownout, barko, ₱20/kilo nga bugas, holiday, ug ordinansa—uban sa mga koordinate sa mapa.',
      metricsEn: `${updates.updates.length} verified updates · ${updateMaps.updateLocations.length} mapped locations · ${updateMaps.dumanhogDetour.routes.length} Dumanhog detour routes`,
      metricsCeb: `${updates.updates.length} ka gisusi nga balita · ${updateMaps.updateLocations.length} ka dapit sa mapa · ${updateMaps.dumanhogDetour.routes.length} ka ruta sa detour sa Dumanhog`,
      recordCount: updates.updates.length,
      periodEn: `Latest update: ${latestUpdateDate}`,
      periodCeb: `Pinakabag-o: ${latestUpdateDate}`,
      reviewedAt: latestUpdateDate,
      publisher: 'DPWH, PROSIELCO, Siquijor LGUs, NFA, BSP & Operators',
      license: null,
      viewer: {
        path: '/updates',
        labelEn: 'Open Updates & Advisories',
        labelCeb: 'Ablihi ang Mga Balita',
      },
      relatedLinks: [
        {
          path: '/government/transparency/infrastructure',
          labelEn: 'Infrastructure tracker',
          labelCeb: 'Mga proyekto sa imprastraktura',
        },
      ],
      downloads: [
        download(
          '/data/updates.json',
          'JSON',
          'Updates feed JSON',
          'Feed sa mga balita (JSON)'
        ),
        download(
          '/data/update-maps.json',
          'JSON',
          'Update locations & detours JSON',
          'Mapa sa mga pahibalo ug detour (JSON)'
        ),
      ],
      keywords: [
        'updates',
        'news',
        'balita',
        'advisory',
        'pahibalo',
        'dumanhog',
        'bridge',
        'tulay',
        'detour',
        'dpwh',
        'rice',
        'bugas',
        'paleng-qr',
        'holiday',
      ],
    },
    {
      id: 'hotlines',
      category: 'safety-health',
      titleEn: 'Emergency & Disaster Response Hotlines',
      titleCeb: 'Mga Numero sa Emerhensiya ug Katalagman',
      summaryEn:
        'Normalized emergency assistance and disaster-response contact directory covering 911, Provincial PDRRMO, Maria Emergency Rescue Team, and all six municipalities (MDRRMO, RHU, PNP, BFP, PCG), preserving source discrepancies transparently.',
      summaryCeb:
        'Direktoryo sa mga numero sa emerhensiya alang sa 911, PDRRMO sa probinsya, Maria Emergency Rescue Team, ug tanang unom ka lungsod (MDRRMO, RHU, PNP, BFP, PCG).',
      metricsEn: `${hotlineRows} normalized hotline entries · Provincial & all 6 municipalities`,
      metricsCeb: `${hotlineRows} ka numero sa hotline · Probinsya ug 6 ka lungsod`,
      recordCount: hotlineRows,
      periodEn: 'National 911 + PDRRMO & municipal rescue cards',
      periodCeb: '911 + mga direktoryo sa PDRRMO ug lungsod',
      reviewedAt: hotlines.metadata.reviewedAt,
      publisher: 'Province of Siquijor PDRRMO & Municipality of Maria',
      license: null,
      viewer: {
        path: '/hotlines',
        labelEn: 'Open Emergency Hotlines',
        labelCeb: 'Ablihi ang Mga Hotline',
      },
      relatedLinks: [
        {
          path: '/readiness',
          labelEn: 'Typhoon & Sea Readiness',
          labelCeb: 'Pagpangandam sa bagyo ug dagat',
        },
      ],
      downloads: [
        download(
          '/data/emergency-hotlines.csv',
          'CSV',
          'Hotlines CSV',
          'Mga hotline (CSV)'
        ),
        download(
          '/data/emergency-hotlines.json',
          'JSON',
          'Normalized hotlines JSON',
          'Mga hotline (JSON)'
        ),
        download(
          '/data/hotlines/siquijor_emergency_hotlines.json',
          'JSON',
          'Raw PDRRMO directory JSON',
          'Orihinal nga direktoryo sa PDRRMO (JSON)',
          'raw'
        ),
        download(
          '/data/hotlines/siquijor_emergency_assistance_contacts.json',
          'JSON',
          'Raw assistance list JSON',
          'Orihinal nga listahan sa tabang (JSON)',
          'raw'
        ),
        download(
          '/data/hotlines/siquijor_maria_and_pdrrmo_hotlines.json',
          'JSON',
          'Raw Maria & PDRRMO cards JSON',
          'Orihinal nga kard sa Maria ug PDRRMO (JSON)',
          'raw'
        ),
      ],
      keywords: [
        'hotline',
        'hotlines',
        'emergency',
        'emerhensiya',
        '911',
        'pdrrmo',
        'mdrrmo',
        'rescue',
        'fire',
        'bfp',
        'police',
        'pnp',
        'coast guard',
        'pcg',
        'rhu',
      ],
    },
    {
      id: 'facilities',
      category: 'safety-health',
      titleEn: 'Hospitals, Police Stations & Mapped Public Facilities',
      titleCeb: 'Mga Ospital, Estasyon sa Pulis ug Publikong Pasilidad',
      summaryEn:
        'Verified records for Siquijor’s hospitals and police stations (PhilHealth & PNP directories) combined with OpenStreetMap coordinates for RHUs, fire stations, Coast Guard sub-stations, seaports, and Siquijor Airport (IQR).',
      summaryCeb:
        'Mga rekord sa mga ospital ug estasyon sa pulis sa Siquijor uban ang mga koordinate sa OpenStreetMap alang sa RHU, bombero, Coast Guard, pantalan, ug tugpahanan sa Siquijor (IQR).',
      metricsEn: `${facilities.facilities.length} core records (${hospitalCount} hospitals, ${policeCount} police offices/stations) · ${facilityOsmCount} OSM-mapped public facilities`,
      metricsCeb: `${facilities.facilities.length} ka nag-unang rekord (${hospitalCount} ka ospital, ${policeCount} ka opisina/estasyon sa pulis) · ${facilityOsmCount} ka pasilidad sa mapa`,
      recordCount: facilities.facilities.length,
      periodEn: 'PhilHealth Sep 2026 & station directories',
      periodCeb: 'PhilHealth Sep 2026 ug mga direktoryo sa estasyon',
      reviewedAt: facilities.metadata.reviewedAt,
      publisher: 'PhilHealth, PNP Siquijor, BFP, PCG, PPA & CAAP',
      license: null,
      viewer: {
        path: '/services/health/hospitals',
        labelEn: 'Open Hospitals & Facilities',
        labelCeb: 'Ablihi ang Mga Ospital ug Pasilidad',
      },
      relatedLinks: [
        {
          path: '/services/public-safety/police-stations',
          labelEn: 'Police stations',
          labelCeb: 'Mga estasyon sa pulis',
        },
        {
          path: '/gateways',
          labelEn: 'Ports & Airport Map',
          labelCeb: 'Mapa sa pantalan ug tugpahanan',
        },
        {
          path: '/map',
          labelEn: 'Unified Island Map',
          labelCeb: 'Hiniusa nga mapa sa isla',
        },
      ],
      downloads: [
        download(
          '/data/facilities.csv',
          'CSV',
          'Facilities CSV',
          'Mga pasilidad (CSV)'
        ),
        download(
          '/data/facilities.json',
          'JSON',
          'Facilities JSON',
          'Mga pasilidad (JSON)'
        ),
        download(
          '/data/facility-sources.json',
          'JSON',
          'Facility sources JSON',
          'Tinubdan sa pasilidad (JSON)',
          'source'
        ),
      ],
      keywords: [
        'hospital',
        'ospital',
        'rhu',
        'health',
        'police',
        'pulis',
        'fire',
        'bombero',
        'coast guard',
        'port',
        'airport',
        'facility',
        'facilities',
        'pasilidad',
      ],
    },
    {
      id: 'noah-hazards',
      category: 'safety-health',
      titleEn: 'Project NOAH Natural Hazard Maps & Facility Screening',
      titleCeb: 'Mapa sa Peligro sa Project NOAH ug Exposure sa mga Pasilidad',
      summaryEn:
        'Siquijor Province vector tile extract of Project NOAH rain-induced landslide susceptibility (with Flow-R debris flow) and Storm Surge Advisory tiers (SSA 1–4), plus coordinate hazard screening for 108 schools and public facilities.',
      summaryCeb:
        'Vector tiles sa Project NOAH para sa Siquijor alang sa landslide ug Storm Surge Advisory (SSA 1–4), lakip ang pagsusi sa exposure sa 108 ka eskwelahan ug publikong pasilidad.',
      metricsEn: `${noah.metadata.addressedTiles} vector tiles (${noah.metadata.vectorLayerCount} layers, z0–z${noah.metadata.maxZoom}) · ${noah.screeningSummary.totalScreenedSites} screened sites (${noah.screeningSummary.sitesInAnyMappedZone} in mapped zones)`,
      metricsCeb: `${noah.metadata.addressedTiles} ka vector tile (${noah.metadata.vectorLayerCount} ka layer, z0–z${noah.metadata.maxZoom}) · ${noah.screeningSummary.totalScreenedSites} ka gisusi nga dapit (${noah.screeningSummary.sitesInAnyMappedZone} sa mapped zone)`,
      recordCount: noah.screeningSummary.totalScreenedSites,
      periodEn: `BetterGov Dataset 22 · Extracted ${noah.metadata.extractedAt}`,
      periodCeb: `BetterGov Dataset 22 · Gikuha ${noah.metadata.extractedAt}`,
      reviewedAt: noah.metadata.extractedAt,
      publisher: 'UP Resilience Institute / Project NOAH via BetterGov.ph',
      license: 'ODC-ODbL 1.0',
      viewer: {
        path: '/hazards',
        labelEn: 'Open NOAH Hazard Maps',
        labelCeb: 'Ablihi ang Mapa sa Peligro (NOAH)',
      },
      relatedLinks: [
        {
          path: '/map',
          labelEn: 'View on Unified Island Map',
          labelCeb: 'Tan-awa sa Hiniusa nga Mapa',
        },
        {
          path: '/readiness',
          labelEn: 'Typhoon & Sea Readiness',
          labelCeb: 'Pagpangandam sa bagyo',
        },
      ],
      downloads: [
        download(
          '/data/siquijor-noah-hazards.pmtiles',
          'PMTiles',
          'Siquijor NOAH PMTiles',
          'NOAH PMTiles'
        ),
        download(
          '/data/noah-facility-exposure.csv',
          'CSV',
          'Facility & school exposure CSV',
          'Exposure sa pasilidad ug eskwelahan (CSV)'
        ),
        download(
          '/data/noah-hazards-summary.json',
          'JSON',
          'Hazard area summary JSON',
          'Sumada sa peligro (JSON)'
        ),
      ],
      keywords: [
        'noah',
        'hazard',
        'hazards',
        'peligro',
        'katalagman',
        'landslide',
        'dahili',
        'storm surge',
        'daluyong',
        'ssa',
        'flood',
        'baha',
        'pmtiles',
        'typhoon',
        'bagyo',
      ],
    },
    {
      id: 'historical-typhoon-tracks',
      category: 'safety-health',
      titleEn: 'Historical Typhoon & Tropical Cyclone Tracks (1884–2026)',
      titleCeb:
        'Kasaysayan sa mga Agi sa Bagyo sa Siquijor ug Visayas (1884–2026)',
      summaryEn:
        '142-year historical tropical cyclone best-track archive for Siquijor Island, the Visayas corridor (519 storms / 33,236 fixes), and all 2,478 Philippines-area cyclones (147,173 full Western North Pacific fixes) extracted from NOAA NCEI IBTrACS v04r01 with GADM v4.1 distances, verified PAGASA local names, and monthly seasonality.',
      summaryCeb:
        '142 ka tuig nga arkibo sa mga agi sa bagyo sa Siquijor, Visayas (519 ka bagyo / 33,236 ka punto), ug tanang 2,478 ka bagyo sa tibuok Pilipinas (147,173 ka punto sa Western Pacific) gikan sa NOAA NCEI IBTrACS v04r01 uban sa gilay-on gikan sa isla, lokal nga ngalan sa PAGASA, ug binulan nga pattern.',
      metricsEn: `${fmt(typhoons.stats.totalPhilippines)} Philippines full tracks · ${fmt(typhoons.stats.totalVisayasCorridor)} Visayas corridor · ${typhoons.stats.within100km} within 100 km · ${typhoons.stats.directCrossings} direct Siquijor hits`,
      metricsCeb: `${fmt(typhoons.stats.totalPhilippines)} ka bagyo sa Pilipinas · ${fmt(typhoons.stats.totalVisayasCorridor)} sa Visayas · ${typhoons.stats.within100km} sulod sa 100 km · ${typhoons.stats.directCrossings} direktang miigo sa Siquijor`,
      recordCount: typhoons.stats.totalPhilippines,
      periodEn: `1884–2026 · IBTrACS v04r01 (updated ${typhoons.metadata.ibtracsLastModifiedUtc.slice(0, 10)})`,
      periodCeb: `1884–2026 · IBTrACS v04r01 (gi-update ${typhoons.metadata.ibtracsLastModifiedUtc.slice(0, 10)})`,
      reviewedAt: typhoons.metadata.importedAt,
      publisher: 'NOAA NCEI (IBTrACS v04r01) & GADM v4.1',
      license: 'Public Domain (NOAA NCEI)',
      viewer: {
        path: '/typhoons',
        labelEn: 'Open Historical Typhoon Explorer',
        labelCeb: 'Ablihi ang Mapa sa Kasaysayan sa Bagyo',
      },
      relatedLinks: [
        {
          path: '/readiness',
          labelEn: 'Typhoon & Sea Readiness',
          labelCeb: 'Pagpangandam sa bagyo',
        },
        {
          path: '/hazards',
          labelEn: 'Project NOAH Hazard Maps',
          labelCeb: 'Mapa sa Peligro (NOAH)',
        },
        {
          path: '/map',
          labelEn: 'Unified Island Map',
          labelCeb: 'Hiniusa nga mapa sa isla',
        },
      ],
      downloads: [
        download(
          '/data/typhoon-tracks-summary.csv',
          'CSV',
          '519-storm Visayas summary CSV',
          'Sumada sa 519 ka bagyo sa Visayas (CSV)'
        ),
        download(
          '/data/typhoon-tracks-visayas.geojson',
          'GeoJSON',
          'All 519 Visayas tracks GeoJSON',
          'Tanang 519 ka track sa Visayas (GeoJSON)'
        ),
        download(
          '/data/typhoon-tracks-siquijor-100km.json',
          'JSON',
          '77 Siquijor ≤100 km tracks JSON',
          '77 ka bagyo sulod sa 100 km (JSON)'
        ),
        download(
          '/data/typhoon-tracks-summary.json',
          'JSON',
          'Statistics & 519-storm catalog JSON',
          'Estadistika ug katalogo (JSON)',
          'extra'
        ),
        download(
          '/data/typhoon-tracks-points.json',
          'JSON',
          'All 33,236 Visayas track fixes JSON',
          'Tanang 33,236 ka punto sa Visayas (JSON)',
          'raw'
        ),
        download(
          '/data/typhoon-tracks-philippines.json',
          'JSON',
          'All 2,478 Philippines full tracks JSON',
          'Tanang 2,478 ka track sa Pilipinas (JSON)',
          'raw'
        ),
      ],
      keywords: [
        'typhoon',
        'typhoons',
        'bagyo',
        'cyclone',
        'hurricane',
        'storm',
        'tracks',
        'ibtracs',
        'noaa',
        'pagasa',
        'odette',
        'rai',
        'pablo',
        'bopha',
        'sendong',
        'washi',
        'basyang',
        'penha',
        'bohol sea',
        'visayas',
        'historical',
        'geojson',
        'csv',
      ],
    },
    {
      id: 'schools',
      category: 'education',
      titleEn: 'DepEd Elementary & Secondary Schools Directory',
      titleCeb: 'Direktoryo sa mga Eskwelahan (Elementarya ug Hayskul)',
      summaryEn:
        'Combined and deduplicated directory of public and private elementary, integrated, and secondary schools in Siquijor Province keyed by DepEd school ID, alongside the original raw elementary and high school exports.',
      summaryCeb:
        'Gihiusa nga direktoryo sa mga eskwelahan sa elementarya, integrated, ug hayskul sa Siquijor gamit ang DepEd school ID, lakip ang orihinal nga listahan sa elementarya ug hayskul.',
      metricsEn: `${schools.metadata.uniqueSchools} unique schools (${schools.metadata.inputRecords} source rows deduplicated)`,
      metricsCeb: `${schools.metadata.uniqueSchools} ka eskwelahan (${schools.metadata.inputRecords} ka orihinal nga rekord)`,
      recordCount: schools.metadata.uniqueSchools,
      periodEn: 'DepEd Siquijor lists · Exported 17 Nov 2026',
      periodCeb: 'Lista sa DepEd Siquijor · Gikuha 17 Nob 2026',
      reviewedAt: '2026-11-17',
      publisher: 'DepEd Schools Division of Siquijor',
      license: null,
      viewer: {
        path: '/services/education/find-school',
        labelEn: 'Open Find a School',
        labelCeb: 'Ablihi ang Pangita og Eskwelahan',
      },
      relatedLinks: [
        {
          path: '/barangays',
          labelEn: 'Schools by barangay',
          labelCeb: 'Eskwelahan matag barangay',
        },
      ],
      downloads: [
        download(
          '/data/schools.csv',
          'CSV',
          'Schools CSV',
          'Mga eskwelahan (CSV)'
        ),
        download(
          '/data/schools.json',
          'JSON',
          'Schools JSON',
          'Mga eskwelahan (JSON)'
        ),
        download(
          '/data/schools/siquijor_elementary_schools.json',
          'JSON',
          'Raw elementary list JSON',
          'Orihinal nga lista sa elementarya (JSON)',
          'raw'
        ),
        download(
          '/data/schools/siquijor_high_schools.json',
          'JSON',
          'Raw high schools list JSON',
          'Orihinal nga lista sa hayskul (JSON)',
          'raw'
        ),
      ],
      keywords: [
        'school',
        'schools',
        'eskwelahan',
        'deped',
        'elementary',
        'high school',
        'hayskul',
        'kindergarten',
        'education',
        'edukasyon',
      ],
    },
    {
      id: 'colleges',
      category: 'education',
      titleEn: 'Colleges & Higher Education Institutions',
      titleCeb: 'Mga Kolehiyo ug Institusyon sa Mas Taas nga Edukasyon',
      summaryEn:
        'UniFAST-listed public and private colleges in Siquijor Province with campus locations, published contacts, and campus-specific degree catalogues backed by field-level citations.',
      summaryCeb:
        'Mga pampubliko ug pribadong kolehiyo sa Siquijor nga nakalista sa UniFAST, uban sa lokasyon sa campus, kontak, ug mga tanyag nga kurso.',
      metricsEn: `${colleges.colleges.length} colleges & campus degree catalogues`,
      metricsCeb: `${colleges.colleges.length} ka kolehiyo ug katalogo sa mga kurso`,
      recordCount: colleges.colleges.length,
      periodEn: 'UniFAST RA 10931 & CHED HEIDA',
      periodCeb: 'UniFAST RA 10931 ug CHED HEIDA',
      reviewedAt: colleges.metadata.reviewedAt,
      publisher: 'UniFAST, CHED & Siquijor Colleges',
      license: null,
      viewer: {
        path: '/services/education/colleges',
        labelEn: 'Open Colleges Directory',
        labelCeb: 'Ablihi ang Mga Kolehiyo',
      },
      relatedLinks: [
        {
          path: '/services/education/scholarships',
          labelEn: 'Scholarship Finder',
          labelCeb: 'Pangita og scholarship',
        },
        {
          path: '/services/education/tesda',
          labelEn: 'TESDA Directory',
          labelCeb: 'Mga sentro sa TESDA',
        },
      ],
      downloads: [
        download(
          '/data/colleges.csv',
          'CSV',
          'Colleges CSV',
          'Mga kolehiyo (CSV)'
        ),
        download(
          '/data/colleges.json',
          'JSON',
          'Colleges JSON',
          'Mga kolehiyo (JSON)'
        ),
        download(
          '/data/college-sources.json',
          'JSON',
          'College sources JSON',
          'Tinubdan sa kolehiyo (JSON)',
          'source'
        ),
      ],
      keywords: [
        'college',
        'colleges',
        'kolehiyo',
        'university',
        'ssc',
        'siquijor state college',
        'unifast',
        'ched',
        'degree',
        'courses',
        'kurso',
      ],
    },
    {
      id: 'education-osm',
      category: 'maps-geo',
      titleEn: 'Education Facilities Map Data (OpenStreetMap / HOTOSM)',
      titleCeb: 'Mapa sa mga Pasilidad sa Edukasyon (OpenStreetMap / HOTOSM)',
      summaryEn:
        'Siquijor Province extract (PH07061) of OpenStreetMap education polygons and points via HOTOSM/HDX, matched to DepEd schools and colleges for interactive mapping.',
      summaryCeb:
        'Datos sa OpenStreetMap para sa Siquijor (PH07061) sa mga eskwelahan ug bilding sa edukasyon gikan sa HOTOSM/HDX.',
      metricsEn: `${fmt(educationOsm.metadata.featureCount)} OSM features · ${educationOsm.metadata.namedFeatureCount} named · ${educationOsm.metadata.matchedSchools}/${educationOsm.metadata.totalSchools} schools matched`,
      metricsCeb: `${fmt(educationOsm.metadata.featureCount)} ka feature sa OSM · ${educationOsm.metadata.namedFeatureCount} may ngalan · ${educationOsm.metadata.matchedSchools}/${educationOsm.metadata.totalSchools} ka eskwelahan natugma`,
      recordCount: educationOsm.metadata.featureCount,
      periodEn: `HOTOSM snapshot ${educationOsm.metadata.snapshotDate}`,
      periodCeb: `Snapshot sa HOTOSM ${educationOsm.metadata.snapshotDate}`,
      reviewedAt: educationOsm.metadata.exportedAt.slice(0, 10),
      publisher: 'OpenStreetMap contributors via HOTOSM / HDX',
      license: 'ODC-ODbL 1.0',
      viewer: {
        path: '/services/education/find-school',
        labelEn: 'View on School Map',
        labelCeb: 'Tan-awa sa Mapa sa Eskwelahan',
      },
      relatedLinks: [
        {
          path: '/map',
          labelEn: 'Unified Island Map',
          labelCeb: 'Hiniusa nga mapa sa isla',
        },
      ],
      downloads: [
        download(
          '/data/education-facilities-osm.geojson',
          'GeoJSON',
          'Education OSM GeoJSON',
          'Edukasyon OSM (GeoJSON)'
        ),
        download(
          '/data/education-facilities-osm.csv',
          'CSV',
          'Named facilities CSV',
          'May ngalan nga pasilidad (CSV)'
        ),
      ],
      keywords: [
        'osm',
        'openstreetmap',
        'hotosm',
        'geojson',
        'gis',
        'map',
        'mapa',
        'education',
        'school',
        'coordinates',
      ],
    },
    {
      id: 'waterways-osm',
      category: 'maps-geo',
      titleEn: 'Waterways, Rivers, Springs & Waterfalls (OpenStreetMap)',
      titleCeb: 'Mga Suba, Tubod ug Busay (OpenStreetMap)',
      summaryEn:
        'Siquijor Province extract (PH07061) of rivers, streams, drains, springs, and waterfalls mapped in OpenStreetMap via HOTOSM/HDX, supporting drainage and watershed exploration.',
      summaryCeb:
        'Datos sa OpenStreetMap para sa Siquijor (PH07061) sa mga suba, sapa, kanal, tubod, ug busay sa isla.',
      metricsEn: `${fmt(waterwaysOsm.metadata.featureCount)} OSM features · ${waterwaysOsm.metadata.namedFeatureCount} named rivers, springs & falls`,
      metricsCeb: `${fmt(waterwaysOsm.metadata.featureCount)} ka feature sa OSM · ${waterwaysOsm.metadata.namedFeatureCount} may ngalan nga suba, tubod ug busay`,
      recordCount: waterwaysOsm.metadata.featureCount,
      periodEn: `HOTOSM snapshot ${waterwaysOsm.metadata.snapshotDate}`,
      periodCeb: `Snapshot sa HOTOSM ${waterwaysOsm.metadata.snapshotDate}`,
      reviewedAt: waterwaysOsm.metadata.exportedAt.slice(0, 10),
      publisher: 'OpenStreetMap contributors via HOTOSM / HDX',
      license: 'ODC-ODbL 1.0',
      viewer: {
        path: '/waterways',
        labelEn: 'Open Waterways Map',
        labelCeb: 'Ablihi ang Mapa sa Suba ug Busay',
      },
      relatedLinks: [
        {
          path: '/map',
          labelEn: 'Unified Island Map',
          labelCeb: 'Hiniusa nga mapa sa isla',
        },
        {
          path: '/hazards',
          labelEn: 'Project NOAH Hazard Maps',
          labelCeb: 'Mapa sa Peligro (NOAH)',
        },
      ],
      downloads: [
        download(
          '/data/waterways-osm.geojson',
          'GeoJSON',
          'Waterways GeoJSON',
          'Mga suba ug busay (GeoJSON)'
        ),
        download(
          '/data/waterways-osm.csv',
          'CSV',
          'Waterways CSV',
          'Mga suba ug busay (CSV)'
        ),
      ],
      keywords: [
        'waterway',
        'waterways',
        'river',
        'suba',
        'stream',
        'waterfall',
        'busay',
        'spring',
        'tubod',
        'drainage',
        'osm',
        'geojson',
        'gis',
      ],
    },
    {
      id: 'points-of-interest-osm',
      category: 'maps-geo',
      titleEn:
        'Points of Interest — Amenities, Shops, Tourism & Landmarks (OpenStreetMap + Local Overlay)',
      titleCeb:
        'Mga Lugar ug Points of Interest — Pasilidad, Tindahan, Turismo ug Landmark (OpenStreetMap + Lokal nga Dugang)',
      summaryEn:
        'Siquijor Province extract (PH07061) of public-facing amenities, shops, tourist attractions, stays, and man-made landmarks from BetterGov.ph Dataset 31 / HOTOSM OpenStreetMap exports, paired with a separate reusable local overlay for community-submitted Siquijor places missing from OSM.',
      summaryCeb:
        'Datos sa OpenStreetMap para sa Siquijor (PH07061) sa mga publikong pasilidad, tindahan, suroyanan, tulganan, ug landmark gikan sa BetterGov.ph Dataset 31 / HOTOSM, uban ang bulag nga lokal nga dugang para sa mga lugar nga wala pa sa OSM.',
      metricsEn: `${fmt(poiOsm.metadata.osmFeatureCount ?? poiOsm.metadata.featureCount)} OSM features${poiOsm.metadata.localFeatureCount ? ` + ${fmt(poiOsm.metadata.localFeatureCount)} local overlay` : ''} · ${fmt(poiOsm.metadata.namedFeatureCount)} named · ${poiOsm.metadata.distinctSubtypes} tag subtypes`,
      metricsCeb: `${fmt(poiOsm.metadata.osmFeatureCount ?? poiOsm.metadata.featureCount)} ka feature sa OSM${poiOsm.metadata.localFeatureCount ? ` + ${fmt(poiOsm.metadata.localFeatureCount)} lokal nga dugang` : ''} · ${fmt(poiOsm.metadata.namedFeatureCount)} may ngalan · ${poiOsm.metadata.distinctSubtypes} ka klase sa tag`,
      recordCount: poiOsm.metadata.featureCount,
      periodEn: `BetterGov.ph Dataset 31 · OSM snapshot ${poiOsm.metadata.snapshotDate}${poiOsm.metadata.localOverlayReviewedAt ? ` · Local overlay ${poiOsm.metadata.localOverlayReviewedAt}` : ''}`,
      periodCeb: `BetterGov.ph Dataset 31 · OSM snapshot ${poiOsm.metadata.snapshotDate}${poiOsm.metadata.localOverlayReviewedAt ? ` · Lokal nga dugang ${poiOsm.metadata.localOverlayReviewedAt}` : ''}`,
      reviewedAt: maxDate([
        '2026-12-31',
        poiOsm.metadata.localOverlayReviewedAt,
      ]),
      publisher:
        'OpenStreetMap contributors via HOTOSM / HDX & BetterGov.ph + BetterSiquijor local overlay',
      license: 'ODC-ODbL 1.0 (OSM extract)',
      viewer: {
        path: '/places',
        labelEn: 'Open Points of Interest Map',
        labelCeb: 'Ablihi ang Mapa sa Mga Lugar',
      },
      relatedLinks: [
        {
          path: '/map',
          labelEn: 'Unified Island Map',
          labelCeb: 'Hiniusa nga mapa sa isla',
        },
        {
          path: '/essentials',
          labelEn: 'Island Essentials',
          labelCeb: 'Mga batakang panginahanglan',
        },
      ],
      downloads: [
        download(
          '/data/points-of-interest-osm.geojson',
          'GeoJSON',
          'Points of Interest GeoJSON (OSM)',
          'Mga lugar sa OSM (GeoJSON)'
        ),
        download(
          '/data/points-of-interest-osm.csv',
          'CSV',
          'Points of Interest CSV (OSM)',
          'Mga lugar sa OSM (CSV)'
        ),
        download(
          '/data/points-of-interest-local.json',
          'JSON',
          'Local POI Overlay JSON',
          'Lokal nga dugang nga lugar (JSON)'
        ),
      ],
      keywords: [
        'poi',
        'points of interest',
        'places',
        'mga lugar',
        'local overlay',
        'amenity',
        'shop',
        'tindahan',
        'tourism',
        'turismo',
        'man_made',
        'landmarks',
        'radio',
        'radyo',
        'radio station',
        'fm',
        '105.9',
        'sincero',
        'atm',
        'bank',
        'pharmacy',
        'botika',
        'restaurant',
        'cafe',
        'hotel',
        'resort',
        'fuel',
        'bakery',
        'viewpoint',
        'lighthouse',
        'bridge',
        'pier',
        'bettergov',
        'dataset 31',
        'osm',
        'openstreetmap',
        'hotosm',
        'geojson',
        'gis',
      ],
    },
    {
      id: 'community-directories',
      category: 'community-guides',
      titleEn:
        'Community Directories (Ordinances, Infrastructure, Fares, Markets & More)',
      titleCeb:
        'Mga Direktoryo sa Komunidad (Ordinansa, Proyekto, Plete, Merkado ug Uban Pa)',
      summaryEn:
        'Nine bilingual community directories backed by dated public sources: municipal ordinances, DPWH/LGU infrastructure projects, barangay officials, tricycle & multicab fares, public markets, local events, scholarships, TESDA centers, and student opportunities.',
      summaryCeb:
        'Siyam ka direktoryo sa komunidad nga adunay tinubdan: mga ordinansa, proyekto sa imprastraktura, kapitan sa barangay, taripa sa plete, merkado, mga kalihokan, scholarship, TESDA, ug kahigayonan sa estudyante.',
      metricsEn: `${totalCommunityListings} records across 9 directories (${community.listings['local-fares'].length} fares, ${community.listings.scholarships.length} scholarships, ${community.listings.tesda.length} TESDA, ${community.listings.events.length} events, ${community.listings['public-markets'].length} markets, ${community.listings.infrastructure.length} projects, ${community.listings['student-opportunities'].length} student ops, ${community.listings['barangay-officials'].length} barangay officials, ${community.listings.ordinances.length} ordinances)`,
      metricsCeb: `${totalCommunityListings} ka rekord sa 9 ka direktoryo (${community.listings['local-fares'].length} plete, ${community.listings.scholarships.length} scholarship, ${community.listings.tesda.length} TESDA, ${community.listings.events.length} kalihokan, ${community.listings['public-markets'].length} merkado, ${community.listings.infrastructure.length} proyekto, ${community.listings['student-opportunities'].length} estudyante, ${community.listings['barangay-officials'].length} kapitan, ${community.listings.ordinances.length} ordinansa)`,
      recordCount: totalCommunityListings,
      periodEn: 'Dated LGU, DPWH, TESDA & agency records',
      periodCeb: 'Mga rekord gikan sa LGU, DPWH, TESDA ug ahensya',
      reviewedAt: communityReviewed,
      publisher: 'Siquijor LGUs, DPWH, TESDA, DOST, CHED & Provincial Gov.',
      license: null,
      viewer: {
        path: '/government/transparency/ordinances',
        labelEn: 'Ordinance Library',
        labelCeb: 'Mga ordinansa',
      },
      relatedLinks: [
        {
          path: '/government/transparency/infrastructure',
          labelEn: `Infrastructure (${community.listings.infrastructure.length})`,
          labelCeb: `Imprastraktura (${community.listings.infrastructure.length})`,
        },
        {
          path: '/government/departments/barangay-officials',
          labelEn: `Barangay Officials (${community.listings['barangay-officials'].length})`,
          labelCeb: `Mga kapitan (${community.listings['barangay-officials'].length})`,
        },
        {
          path: '/services/tourism/local-fares',
          labelEn: `Local Fares (${community.listings['local-fares'].length})`,
          labelCeb: `Plete (${community.listings['local-fares'].length})`,
        },
        {
          path: '/services/business/public-markets',
          labelEn: `Markets (${community.listings['public-markets'].length})`,
          labelCeb: `Merkado (${community.listings['public-markets'].length})`,
        },
        {
          path: '/services/tourism/events',
          labelEn: `Events (${community.listings.events.length})`,
          labelCeb: `Kalihokan (${community.listings.events.length})`,
        },
        {
          path: '/services/education/scholarships',
          labelEn: `Scholarships (${community.listings.scholarships.length})`,
          labelCeb: `Scholarships (${community.listings.scholarships.length})`,
        },
        {
          path: '/services/education/tesda',
          labelEn: `TESDA (${community.listings.tesda.length})`,
          labelCeb: `TESDA (${community.listings.tesda.length})`,
        },
        {
          path: '/services/education/student-opportunities',
          labelEn: `Student Ops (${community.listings['student-opportunities'].length})`,
          labelCeb: `Estudyante (${community.listings['student-opportunities'].length})`,
        },
      ],
      downloads: [
        download(
          '/data/community.json',
          'JSON',
          'All community records JSON',
          'Tanang rekord sa komunidad (JSON)'
        ),
        download(
          '/data/community-sources.json',
          'JSON',
          'Community sources JSON',
          'Mga tinubdan sa komunidad (JSON)',
          'source'
        ),
      ],
      keywords: [
        'ordinance',
        'ordinansa',
        'infrastructure',
        'imprastraktura',
        'dpwh',
        'fare',
        'plete',
        'tricycle',
        'market',
        'merkado',
        'kadiwa',
        'event',
        'pista',
        'scholarship',
        'tesda',
        'student',
        'kapitan',
        'punong barangay',
        'capilay',
        'tulapos',
      ],
    },
    {
      id: 'service-guides',
      category: 'community-guides',
      titleEn: 'Citizen, Business & General Service Guides',
      titleCeb: 'Mga Giya sa Serbisyo sa Lungsoranon ug Negosyo',
      summaryEn:
        'Machine-readable exports of BetterSiquijor’s verified government service guides—including requirements, procedures, fees, and source registers for PSA certificates, passports, AICS, business permits, BIR, LTO, PhilHealth, utilities, and travel.',
      summaryCeb:
        'Ma-download nga mga giya sa serbisyo sa gobyerno sa BetterSiquijor—lakip ang mga kinahanglanon, lakang, bayranan, ug tinubdan alang sa PSA, pasaporte, AICS, permiso sa negosyo, BIR, LTO, ug PhilHealth.',
      metricsEn: `${totalExportedGuides} exported guides (${serviceGuidesGroup?.guides.length ?? 0} general, ${businessGuidesGroup?.guides.length ?? 0} business, ${citizenGuidesGroup?.guides.length ?? 0} structured citizen guides)`,
      metricsCeb: `${totalExportedGuides} ka giya (${serviceGuidesGroup?.guides.length ?? 0} kinatibuk-an, ${businessGuidesGroup?.guides.length ?? 0} negosyo, ${citizenGuidesGroup?.guides.length ?? 0} serbisyo sa lungsoranon)`,
      recordCount: totalExportedGuides,
      periodEn: 'Verified agency charters & procedures',
      periodCeb: 'Mga charter ug proseso sa ahensya',
      reviewedAt: serviceGuidesReviewed,
      publisher: 'PSA, PhilHealth, DepEd, DSWD, DFA, DTI, BIR, LTO & LGUs',
      license: null,
      viewer: {
        path: '/services',
        labelEn: 'Browse All Services',
        labelCeb: 'Tan-awa ang Tanang Serbisyo',
      },
      relatedLinks: [
        {
          path: '/checklists',
          labelEn: 'Service Checklists',
          labelCeb: 'Checklist sa mga serbisyo',
        },
        {
          path: '/services/business',
          labelEn: 'Business & Livelihood',
          labelCeb: 'Negosyo ug panginabuhian',
        },
        {
          path: '/services/citizen-services',
          labelEn: 'Citizen Services',
          labelCeb: 'Serbisyo sa lungsoranon',
        },
      ],
      downloads: [
        download(
          '/data/service-guides.json',
          'JSON',
          'Service guides JSON',
          'Mga giya sa serbisyo (JSON)'
        ),
        download(
          '/data/business-service-guides.json',
          'JSON',
          'Business guides JSON',
          'Giya sa negosyo (JSON)'
        ),
        download(
          '/data/citizen-service-guides.json',
          'JSON',
          'Citizen guides JSON',
          'Giya sa lungsoranon (JSON)'
        ),
        download(
          '/data/service-sources.json',
          'JSON',
          'Service sources JSON',
          'Tinubdan sa serbisyo (JSON)',
          'source'
        ),
        download(
          '/data/business-service-sources.json',
          'JSON',
          'Business sources JSON',
          'Tinubdan sa negosyo (JSON)',
          'source'
        ),
        download(
          '/data/citizen-service-sources.json',
          'JSON',
          'Citizen sources JSON',
          'Tinubdan sa lungsoranon (JSON)',
          'source'
        ),
      ],
      keywords: [
        'service',
        'services',
        'serbisyo',
        'guide',
        'giya',
        'psa',
        'passport',
        'aics',
        'dswd',
        'business',
        'permit',
        'dti',
        'bir',
        'lto',
        'philhealth',
        'checklist',
      ],
    },
    {
      id: 'source-catalogue',
      category: 'community-guides',
      titleEn: 'Master Source Catalogue & Data Manifest',
      titleCeb: 'Kinatibuk-ang Talaan sa Tinubdan ug Manifest sa Datos',
      summaryEn:
        'Complete deduplicated register of every primary government publication, official agency URL, edition date, review date, and archived source document cited across BetterSiquijor, plus this machine-readable dataset catalog.',
      summaryCeb:
        'Kompletong listahan sa matag opisyal nga publikasyon sa gobyerno, URL, petsa sa edisyon, ug petsa sa pagsusi nga gikutlo sa BetterSiquijor, lakip kining manifest sa tanang dataset.',
      metricsEn: `${fmt(sourceCatalogue.sourceCount)} verified primary-source citations`,
      metricsCeb: `${fmt(sourceCatalogue.sourceCount)} ka gisusi nga tinubdan`,
      recordCount: sourceCatalogue.sourceCount,
      periodEn: `Catalogue reviewed ${sourceCatalogue.reviewed}`,
      periodCeb: `Gisusi niadtong ${sourceCatalogue.reviewed}`,
      reviewedAt: sourceCatalogue.reviewed,
      publisher: 'BetterSiquijor (compiled from official agency publications)',
      license: null,
      viewer: {
        path: '/government/sources/catalogue',
        labelEn: 'Open Source Catalogue',
        labelCeb: 'Ablihi ang Talaan sa Tinubdan',
      },
      relatedLinks: [
        {
          path: '/verify',
          labelEn: 'Verify Siquijor Data & FOI',
          labelCeb: 'Tabang sa pag-verify sa datos',
        },
        {
          path: '/government/sources',
          labelEn: 'Sources & Methodology',
          labelCeb: 'Mga tinubdan ug pamaagi',
        },
      ],
      downloads: [
        download(
          '/data/source-catalogue.csv',
          'CSV',
          'Source catalogue CSV',
          'Talaan sa tinubdan (CSV)'
        ),
        download(
          '/data/source-catalogue.json',
          'JSON',
          'Source catalogue JSON',
          'Talaan sa tinubdan (JSON)'
        ),
        download(
          '/data/data-catalog.json',
          'JSON',
          'Data catalog manifest JSON',
          'Manifest sa tanang datos (JSON)',
          'source'
        ),
        download(
          '/data/bettergov-sources.json',
          'JSON',
          'BetterGov.ph sources JSON',
          'Mga tinubdan sa BetterGov.ph (JSON)',
          'source'
        ),
      ],
      keywords: [
        'source',
        'sources',
        'tinubdan',
        'catalogue',
        'catalog',
        'citations',
        'manifest',
        'open data',
        'metadata',
        'methodology',
        'verify',
      ],
    },
    {
      id: 'admin-boundaries',
      category: 'maps-geo',
      titleEn: 'Provincial, Municipal & Barangay Boundaries (GeoJSON)',
      titleCeb: 'Mga Utlanan sa Probinsya, Lungsod ug Barangay (GeoJSON)',
      summaryEn:
        'PSGC-matched administrative boundary polygons for Siquijor Province, all 6 municipalities, and all 134 barangays extracted from BetterGov.ph Dataset 23 (NAMRIA / PSA), enriched with 2024 NIR PSGC codes, land areas, and population densities.',
      summaryCeb:
        'Mga polygon sa utlanan sa Probinsya sa Siquijor, 6 ka lungsod, ug tanang 134 ka barangay gikan sa BetterGov.ph Dataset 23 (NAMRIA / PSA) lakip ang 2024 NIR PSGC code, gidak-on sa yuta, ug densidad sa populasyon.',
      metricsEn: `1 province · 6 municipalities · ${fmt(boundariesSummary.metadata.barangayCount)} barangays · ${boundariesSummary.metadata.provinceAreaSqKm} km²`,
      metricsCeb: `1 probinsya · 6 ka lungsod · ${fmt(boundariesSummary.metadata.barangayCount)} ka barangay · ${boundariesSummary.metadata.provinceAreaSqKm} km²`,
      recordCount: boundariesSummary.metadata.barangayCount,
      periodEn: 'BetterGov.ph Dataset 23 (v2026.4.13.0 · NAMRIA 2023-11-06)',
      periodCeb: 'BetterGov.ph Dataset 23 (v2026.4.13.0 · NAMRIA 2023-11-06)',
      reviewedAt: '2027-01-01',
      publisher: 'Manuel Balmeo / NAMRIA / PSA via BetterGov.ph (Dataset 23)',
      license: 'MIT',
      viewer: {
        path: '/barangays',
        labelEn: 'Explore Barangay Boundary Maps',
        labelCeb: 'Tan-awa ang Mapa sa mga Barangay',
      },
      relatedLinks: [
        {
          path: '/map',
          labelEn: 'Toggle boundaries on Island Map',
          labelCeb: 'Ipakita ang utlanan sa Mapa sa Isla',
        },
        {
          path: '/government/municipalities/compare',
          labelEn: 'Municipal Choropleth Comparison',
          labelCeb: 'Pagtandi sa mga lungsod',
        },
      ],
      downloads: [
        download(
          '/data/siquijor-barangays.geojson',
          'GeoJSON',
          '134 Barangay Boundaries GeoJSON',
          'Utlanan sa 134 ka barangay (GeoJSON)'
        ),
        download(
          '/data/siquijor-municipalities.geojson',
          'GeoJSON',
          '6 Municipality Boundaries GeoJSON',
          'Utlanan sa 6 ka lungsod (GeoJSON)'
        ),
        download(
          '/data/siquijor-province-boundary.geojson',
          'GeoJSON',
          'Province Boundary GeoJSON',
          'Utlanan sa probinsya (GeoJSON)'
        ),
      ],
      keywords: [
        'boundary',
        'boundaries',
        'utlanan',
        'polygon',
        'barangay',
        'municipality',
        'psgc',
        'namria',
        'geojson',
        'bettergov',
        'dataset 23',
      ],
    },
    {
      id: 'osm-vector-basemap',
      category: 'maps-geo',
      titleEn: 'Offline Siquijor OpenStreetMap Vector Tiles (PMTiles)',
      titleCeb:
        'Offline nga Vector Map Tiles sa Siquijor (OpenStreetMap PMTiles)',
      summaryEn:
        'Self-contained Siquijor Province vector tile extract (z7–z14, 12 HOTOSM layers including roads, buildings, waterways, ports, and amenities) from BetterGov.ph Dataset 42 for fast offline-ready basemap rendering.',
      summaryCeb:
        'Vector tile archive sa Siquijor (z7–z14, 12 ka layer sa HOTOSM lakip dalan, bilding, suba, ug pantalan) gikan sa BetterGov.ph Dataset 42 para sa offline nga mapa.',
      metricsEn: `${fmt(osmVectorManifest.extractedArchive.tileCount)} vector tiles (z7–z14) · 12 OSM layers`,
      metricsCeb: `${fmt(osmVectorManifest.extractedArchive.tileCount)} ka vector tile (z7–z14) · 12 ka layer sa OSM`,
      recordCount: osmVectorManifest.extractedArchive.tileCount,
      periodEn: 'BetterGov.ph Dataset 42 · Snapshot 2026-10-13',
      periodCeb: 'BetterGov.ph Dataset 42 · Snapshot 2026-10-13',
      reviewedAt: '2027-01-01',
      publisher: 'BetterGov.ph / OpenStreetMap contributors / HOT (Dataset 42)',
      license: 'ODC-ODbL 1.0',
      viewer: {
        path: '/map',
        labelEn: 'Open Island Map (Offline Layer)',
        labelCeb: 'Ablihi ang Mapa sa Isla (Offline)',
      },
      relatedLinks: [
        {
          path: '/hazards',
          labelEn: 'Project NOAH Hazard Maps',
          labelCeb: 'Mapa sa Peligro (NOAH)',
        },
      ],
      downloads: [
        download(
          '/data/siquijor-osm-vector.pmtiles',
          'PMTiles',
          'Siquijor OSM Vector PMTiles',
          'Siquijor OSM Vector (PMTiles)'
        ),
        download(
          '/data/siquijor-osm-vector-manifest.json',
          'JSON',
          'OSM PMTiles manifest JSON',
          'Manifest sa OSM PMTiles (JSON)',
          'source'
        ),
      ],
      keywords: [
        'pmtiles',
        'offline map',
        'vector tiles',
        'basemap',
        'osm',
        'openstreetmap',
        'roads',
        'bettergov',
        'dataset 42',
      ],
    },
    {
      id: 'osm-civic-complements',
      category: 'maps-geo',
      titleEn:
        'HOTOSM Civic Layers — Financial, Cultural, Health, Ports & Critical Facilities',
      titleCeb:
        'Mga Layer sa HOTOSM — Bangko/ATM, Kultura, Panglawas, Pantalan ug Pasilidad',
      summaryEn:
        'Siquijor Province (PH07061) extracts from BetterGov.ph Datasets 26, 30, 32, 33, 34, and 35 covering banks & ATMs, cultural/heritage places, Barangay Health Stations & clinics, sea ports, Siquijor Airport aeroway features, and critical facilities.',
      summaryCeb:
        'Mga extract para sa Siquijor (PH07061) gikan sa BetterGov.ph Datasets 26, 30, 32, 33, 34, ug 35 alang sa bangko ug ATM, simbahan ug kultura, health station, pantalan, tugpahanan, ug kritikal nga pasilidad.',
      metricsEn: `${fmt(osmLayers.financialServices.featureCount)} banks/ATMs · ${fmt(osmLayers.culturalPlaces.featureCount)} cultural · ${fmt(osmLayers.healthFacilities.featureCount)} health · ${fmt(osmLayers.seaPorts.featureCount + osmLayers.airports.featureCount)} ports/air · ${fmt(osmLayers.criticalFacilities.recordCount)} critical`,
      metricsCeb: `${fmt(osmLayers.financialServices.featureCount)} bangko/ATM · ${fmt(osmLayers.culturalPlaces.featureCount)} kultura · ${fmt(osmLayers.healthFacilities.featureCount)} panglawas · ${fmt(osmLayers.seaPorts.featureCount + osmLayers.airports.featureCount)} pantalan/air · ${fmt(osmLayers.criticalFacilities.recordCount)} kritikal`,
      recordCount:
        osmLayers.financialServices.featureCount +
        osmLayers.culturalPlaces.featureCount +
        osmLayers.healthFacilities.featureCount +
        osmLayers.seaPorts.featureCount +
        osmLayers.airports.featureCount +
        osmLayers.criticalFacilities.recordCount,
      periodEn: 'HOTOSM 2026-10-12 & Critical Facilities 2026-11-12',
      periodCeb: 'HOTOSM 2026-10-12 ug Critical Facilities 2026-11-12',
      reviewedAt: '2027-01-01',
      publisher:
        'Humanitarian OpenStreetMap Team (HOT) & BetterGov.ph (Datasets 26, 30, 32–35)',
      license: 'ODC-ODbL 1.0',
      viewer: {
        path: '/map',
        labelEn: 'Explore on Island Map',
        labelCeb: 'Tan-awa sa Mapa sa Isla',
      },
      relatedLinks: [
        {
          path: '/essentials',
          labelEn: 'Banks & ATMs in Essentials',
          labelCeb: 'Mga Bangko ug ATM',
        },
        {
          path: '/services/health/rural-health-units',
          labelEn: 'Health Facilities & BHS',
          labelCeb: 'Mga Health Station',
        },
        {
          path: '/gateways',
          labelEn: 'Ports & Airport Map',
          labelCeb: 'Mga Pantalan ug Tugpahanan',
        },
      ],
      downloads: [
        download(
          '/data/financial-services-osm.geojson',
          'GeoJSON',
          'Banks & ATMs GeoJSON',
          'Bangko ug ATM (GeoJSON)'
        ),
        download(
          '/data/cultural-places-osm.geojson',
          'GeoJSON',
          'Cultural Places GeoJSON',
          'Kultura ug Simbahan (GeoJSON)'
        ),
        download(
          '/data/health-facilities-osm.geojson',
          'GeoJSON',
          'Health Facilities GeoJSON',
          'Mga Health Facility (GeoJSON)'
        ),
        download(
          '/data/financial-services-osm.csv',
          'CSV',
          'Banks & ATMs CSV',
          'Bangko ug ATM (CSV)',
          'extra'
        ),
        download(
          '/data/cultural-places-osm.csv',
          'CSV',
          'Cultural Places CSV',
          'Kultura ug Simbahan (CSV)',
          'extra'
        ),
        download(
          '/data/health-facilities-osm.csv',
          'CSV',
          'Health Facilities CSV',
          'Mga Health Facility (CSV)',
          'extra'
        ),
        download(
          '/data/sea-ports-osm.geojson',
          'GeoJSON',
          'Sea Ports GeoJSON',
          'Mga Pantalan (GeoJSON)',
          'extra'
        ),
        download(
          '/data/sea-ports-osm.csv',
          'CSV',
          'Sea Ports CSV',
          'Mga Pantalan (CSV)',
          'extra'
        ),
        download(
          '/data/airports-osm.geojson',
          'GeoJSON',
          'Airport Aeroway GeoJSON',
          'Tugpahanan (GeoJSON)',
          'extra'
        ),
        download(
          '/data/airports-osm.csv',
          'CSV',
          'Airport Aeroway CSV',
          'Tugpahanan (CSV)',
          'extra'
        ),
        download(
          '/data/critical-facilities.json',
          'JSON',
          'Critical Facilities JSON',
          'Kritikal nga Pasilidad (JSON)',
          'extra'
        ),
        download(
          '/data/critical-facilities.csv',
          'CSV',
          'Critical Facilities CSV',
          'Kritikal nga Pasilidad (CSV)',
          'extra'
        ),
      ],
      keywords: [
        'bank',
        'atm',
        'financial',
        'cultural',
        'church',
        'heritage',
        'health',
        'bhs',
        'barangay health station',
        'seaport',
        'airport',
        'critical facilities',
        'hotosm',
        'bettergov',
      ],
    },
    {
      id: 'noah-building-exposure',
      category: 'safety-health',
      titleEn:
        'Building-Level Project NOAH Hazard Exposure (OSM Buildings × NOAH)',
      titleCeb:
        'Exposure sa mga Bilding sa Peligro sa Project NOAH (OSM × NOAH)',
      summaryEn:
        'Barangay- and municipality-level hazard exposure counts computed by intersecting 11,399 OpenStreetMap Siquijor building centroids (BetterGov.ph Dataset 40) against Project NOAH z14 landslide and Storm Surge Advisory (SSA 1–4) polygons.',
      summaryCeb:
        'Ihap sa mga namapa nga bilding sa matag barangay ug lungsod nga nahimutang sa landslide ug Storm Surge Advisory (SSA 1–4) sa Project NOAH gikan sa 11,399 ka bilding sa OpenStreetMap (BetterGov.ph Dataset 40).',
      metricsEn: `${fmt(bldgExposure.province.totalBuildings)} OSM buildings screened · ${fmt(bldgExposure.province.anyHazard)} (${bldgExposure.province.pctAnyHazard}%) in NOAH zones · ${fmt(bldgExposure.province.ssa4)} SSA 4`,
      metricsCeb: `${fmt(bldgExposure.province.totalBuildings)} ka bilding gisusi · ${fmt(bldgExposure.province.anyHazard)} (${bldgExposure.province.pctAnyHazard}%) sa NOAH zone · ${fmt(bldgExposure.province.ssa4)} sa SSA 4`,
      recordCount: bldgExposure.province.totalBuildings,
      periodEn: 'HOTOSM Buildings 2026-10-12 × Project NOAH Dataset 22',
      periodCeb: 'HOTOSM Buildings 2026-10-12 × Project NOAH Dataset 22',
      reviewedAt: '2027-01-01',
      publisher:
        'HOTOSM & Project NOAH via BetterGov.ph (Datasets 40, 22 & 23)',
      license: 'ODC-ODbL 1.0',
      viewer: {
        path: '/hazards',
        labelEn: 'Explore Building Hazard Exposure',
        labelCeb: 'Tan-awa ang Exposure sa mga Bilding',
      },
      relatedLinks: [
        {
          path: '/barangays',
          labelEn: 'Barangay Hazard Profiles',
          labelCeb: 'Profile sa matag barangay',
        },
        {
          path: '/projects',
          labelEn: 'DPWH Flood Control Projects',
          labelCeb: 'Mga Proyekto sa Flood Control',
        },
      ],
      downloads: [
        download(
          '/data/noah-building-exposure.csv',
          'CSV',
          'Building exposure by barangay CSV',
          'Exposure sa bilding matag barangay (CSV)'
        ),
        download(
          '/data/noah-building-exposure.json',
          'JSON',
          'Building exposure summary JSON',
          'Sumada sa exposure sa bilding (JSON)'
        ),
      ],
      keywords: [
        'building',
        'buildings',
        'exposure',
        'noah',
        'landslide',
        'storm surge',
        'ssa4',
        'barangay',
        'hazard',
        'bettergov',
        'dataset 40',
      ],
    },
    {
      id: 'coa-audits',
      category: 'governance',
      titleEn:
        'COA LGU Annual Financial Reports, Audit Opinions & Findings (2002–2025)',
      titleCeb:
        'COA Annual Financial Reports, Audit Opinions ug Findings sa Siquijor (2002–2025)',
      summaryEn:
        'Multi-year COA Annual Financial Reports for Siquijor Province and all 6 municipalities (assets, liabilities, equity, revenue, expenses, surplus), aggregated barangay finances (2010–2025), COA audit opinions (2009–2025), and 142 itemized audit findings (2017–2025), plus BIR RDO 79 tax collection trends.',
      summaryCeb:
        'Tinuig nga taho sa panalapi sa COA alang sa Probinsya sa Siquijor ug 6 ka lungsod (2002–2025), hiniusang panalapi sa mga barangay (2010–2025), mga audit opinion (2009–2025), ug 142 ka audit finding (2017–2025), uban sa koleksyon sa buhis sa BIR RDO 79.',
      metricsEn: `${fmt(coaAudits.metadata.financialProfileCount)} LGU profiles · ${fmt(coaAudits.metadata.barangayProfileCount)} barangay aggregates · ${fmt(coaAudits.metadata.auditOpinionCount)} opinions · ${fmt(coaAudits.metadata.auditFindingCount)} findings`,
      metricsCeb: `${fmt(coaAudits.metadata.financialProfileCount)} ka rekord sa LGU · ${fmt(coaAudits.metadata.barangayProfileCount)} ka sumada sa barangay · ${fmt(coaAudits.metadata.auditOpinionCount)} ka opinion · ${fmt(coaAudits.metadata.auditFindingCount)} ka finding`,
      recordCount: coaAudits.metadata.auditFindingCount,
      periodEn: `CY ${coaAudits.metadata.financialYearRange[0]}–${coaAudits.metadata.financialYearRange[1]} · BIR 2005–Sep 2025`,
      periodCeb: `CY ${coaAudits.metadata.financialYearRange[0]}–${coaAudits.metadata.financialYearRange[1]} · BIR 2005–Sep 2025`,
      reviewedAt: '2027-01-01',
      publisher: 'Commission on Audit & BIR via BetterGov.ph (Datasets 45 & 8)',
      license: 'CC0 1.0 Universal',
      viewer: {
        path: '/audits',
        labelEn: 'Open COA Audits & LGU Finance Tracker',
        labelCeb: 'Ablihi ang COA Audits ug Panalapi sa LGU',
      },
      relatedLinks: [
        {
          path: '/government/municipalities/compare',
          labelEn: 'Compare municipalities',
          labelCeb: 'Itandi ang mga lungsod',
        },
        {
          path: '/data?dataset=finances',
          labelEn: 'Provincial SRE Records',
          labelCeb: 'Rekord sa Panalapi sa Probinsya',
        },
      ],
      downloads: [
        download(
          '/data/coa-audits.json',
          'JSON',
          'Full COA Audits & Financials JSON',
          'Kompletong COA Audits ug Panalapi (JSON)'
        ),
        download(
          '/data/coa-audit-findings.csv',
          'CSV',
          'COA Audit Findings CSV',
          'Mga Audit Finding sa COA (CSV)'
        ),
        download(
          '/data/coa-audit-opinions.csv',
          'CSV',
          'COA Audit Opinions CSV',
          'Mga Audit Opinion sa COA (CSV)'
        ),
        download(
          '/data/coa-lgu-financials.csv',
          'CSV',
          'LGU Multi-Year Financials CSV',
          'Tinuig nga Panalapi sa LGU (CSV)',
          'extra'
        ),
        download(
          '/data/bir-collections.json',
          'JSON',
          'BIR RDO 79 Collections JSON',
          'Koleksyon sa BIR RDO 79 (JSON)',
          'extra'
        ),
        download(
          '/data/bir-collections.csv',
          'CSV',
          'BIR RDO 79 Collections CSV',
          'Koleksyon sa BIR RDO 79 (CSV)',
          'extra'
        ),
      ],
      keywords: [
        'coa',
        'audit',
        'opinion',
        'findings',
        'qualified',
        'unqualified',
        'lgu finance',
        'barangay finance',
        'assets',
        'revenue',
        'bir',
        'tax collection',
        'rdo 79',
        'bettergov',
        'dataset 45',
        'dataset 8',
      ],
    },
    {
      id: 'dpwh-projects',
      category: 'governance',
      titleEn: 'DPWH Infrastructure & Flood Control Projects Tracker',
      titleCeb: 'Tracker sa mga Proyekto sa DPWH ug Flood Control sa Siquijor',
      summaryEn:
        'Geocoded archive of Siquijor DPWH infrastructure projects (roads, bridges, buildings, water supply, and flood control) from BetterGov.ph Dataset 19, cross-referenced without double-counting against BetterGov.ph Dataset 2 (Flood Control Projects Dashboard).',
      summaryCeb:
        'Arkibo nga may mapa sa mga proyekto sa DPWH sa Siquijor (dalan, tulay, bilding, tubig, ug flood control) gikan sa BetterGov.ph Dataset 19 ug gi-cross-reference sa Dataset 2 (Flood Control Dashboard).',
      metricsEn: `${fmt(dpwhSummary.metadata.projectCount)} projects (${fmt(dpwhSummary.metadata.mappedProjectCount)} mapped) · ${fmt(dpwhSummary.metadata.floodControlCount)} flood control · ₱${(dpwhSummary.metadata.totalBudgetPhp / 1e9).toFixed(2)}B total budget`,
      metricsCeb: `${fmt(dpwhSummary.metadata.projectCount)} ka proyekto (${fmt(dpwhSummary.metadata.mappedProjectCount)} sa mapa) · ${fmt(dpwhSummary.metadata.floodControlCount)} flood control · ₱${(dpwhSummary.metadata.totalBudgetPhp / 1e9).toFixed(2)}B badyet`,
      recordCount: dpwhSummary.metadata.projectCount,
      periodEn: `FY ${dpwhSummary.metadata.yearRange[0]}–${dpwhSummary.metadata.yearRange[1]} · BetterGov Datasets 19 & 2`,
      periodCeb: `FY ${dpwhSummary.metadata.yearRange[0]}–${dpwhSummary.metadata.yearRange[1]} · BetterGov Datasets 19 ug 2`,
      reviewedAt: '2027-01-01',
      publisher: 'DPWH via BetterGov.ph (Datasets 19 & 2)',
      license: 'CC0 1.0 Universal',
      viewer: {
        path: '/projects',
        labelEn: 'Open DPWH Projects Map & Tracker',
        labelCeb: 'Ablihi ang Mapa ug Tracker sa DPWH',
      },
      relatedLinks: [
        {
          path: '/government/transparency/infrastructure',
          labelEn: 'Curated Infrastructure Notes',
          labelCeb: 'Mga proyekto sa imprastraktura',
        },
        {
          path: '/hazards',
          labelEn: 'Compare with Project NOAH Hazards',
          labelCeb: 'Itandi sa Project NOAH',
        },
      ],
      downloads: [
        download(
          '/data/dpwh-projects.csv',
          'CSV',
          'DPWH Projects CSV',
          'Mga proyekto sa DPWH (CSV)'
        ),
        download(
          '/data/dpwh-projects.geojson',
          'GeoJSON',
          'Mapped DPWH Projects GeoJSON',
          'Mapa sa mga proyekto sa DPWH (GeoJSON)'
        ),
        download(
          '/data/dpwh-projects.json',
          'JSON',
          'Full DPWH Projects JSON',
          'Kompletong datos sa DPWH (JSON)'
        ),
      ],
      keywords: [
        'dpwh',
        'infrastructure',
        'imprastraktura',
        'roads',
        'bridges',
        'flood control',
        'contractor',
        'projects',
        'proyekto',
        'bettergov',
        'dataset 19',
        'dataset 2',
      ],
    },
    {
      id: 'philgeps-procurement',
      category: 'governance',
      titleEn: 'Open PhilGEPS Siquijor Procurement Archive (2002–2025)',
      titleCeb:
        'Arkibo sa Subasta ug Kontrata sa PhilGEPS sa Siquijor (2002–2025)',
      summaryEn:
        'Deduplicated Siquijor public procurement notices and awarded contracts from BetterGov.ph Dataset 5 covering the Provincial Government, all 6 municipalities, DPWH Siquijor DEO, DepEd, SSC, MSWD, and regional deliveries, keeping ABC ceilings strictly separate from awarded contract amounts.',
      summaryCeb:
        'Mga pahibalo sa subasta ug gi-award nga kontrata sa PhilGEPS sa Siquijor gikan sa BetterGov.ph Dataset 5 alang sa probinsya, 6 ka lungsod, DPWH, DepEd, SSC, ug MSWD.',
      metricsEn: `${fmt(procSummary.metadata.uniqueNoticeCount)} notices · ${fmt(procSummary.metadata.uniqueAwardCount)} awards (${fmt(procSummary.metadata.localEntityAwardCount)} local entities)`,
      metricsCeb: `${fmt(procSummary.metadata.uniqueNoticeCount)} ka subasta · ${fmt(procSummary.metadata.uniqueAwardCount)} ka gi-award (${fmt(procSummary.metadata.localEntityAwardCount)} lokal nga opisina)`,
      recordCount: procSummary.metadata.uniqueAwardCount,
      periodEn: `${procSummary.metadata.dateRange[0]} to ${procSummary.metadata.dateRange[1]}`,
      periodCeb: `${procSummary.metadata.dateRange[0]} hangtod ${procSummary.metadata.dateRange[1]}`,
      reviewedAt: '2027-01-01',
      publisher: 'PhilGEPS via BetterGov.ph (Dataset 5)',
      license: 'CC0 1.0 Universal',
      viewer: {
        path: '/procurement',
        labelEn: 'Open PhilGEPS Procurement Explorer',
        labelCeb: 'Ablihi ang Explorer sa PhilGEPS',
      },
      relatedLinks: [
        {
          path: '/government/transparency/procurement',
          labelEn: 'Verified Procurement Notices Guide',
          labelCeb: 'Giya sa pagpamalit ug subasta',
        },
        {
          path: '/audits',
          labelEn: 'COA Audits & LGU Finance',
          labelCeb: 'COA Audits ug Panalapi',
        },
      ],
      downloads: [
        download(
          '/data/procurement-summary.json',
          'JSON',
          'Procurement Analytics Summary JSON',
          'Sumada sa PhilGEPS (JSON)'
        ),
        download(
          '/data/procurement-awards.csv',
          'CSV',
          'All Siquijor Awards CSV',
          'Tanang gi-award nga kontrata (CSV)'
        ),
        download(
          '/data/procurement-awards.json',
          'JSON',
          'All Siquijor Awards JSON',
          'Tanang gi-award nga kontrata (JSON)'
        ),
      ],
      keywords: [
        'philgeps',
        'procurement',
        'bidding',
        'subasta',
        'tender',
        'award',
        'contractor',
        'supplier',
        'abc',
        'contract',
        'bettergov',
        'dataset 5',
      ],
    },
    {
      id: 'bir-zonal-values',
      category: 'governance',
      titleEn: 'BIR Land Zonal Values by Street & Barangay (PSGC-Linked)',
      titleCeb: 'BIR Zonal Values sa Yuta matag Dalan ug Barangay (PSGC)',
      summaryEn:
        'In-force Bureau of Internal Revenue (RDO 79) land zonal valuation schedules in PHP per square meter across all 6 Siquijor municipalities and 127 PSGC-matched barangays, searchable by street, vicinity, and residential/commercial/agricultural classification.',
      summaryCeb:
        'Kasamtangang BIR RDO 79 zonal value sa yuta (₱ matag metro kwadrado) sa tanang 6 ka lungsod ug 127 ka barangay sa Siquijor, mapangita sumala sa dalan, lugar, ug klase sa yuta.',
      metricsEn: `${fmt(zonalSummary.metadata.entryCount)} valuation rows · 6 municipalities · ${fmt(zonalSummary.metadata.matchedBarangayCount)} matched barangays`,
      metricsCeb: `${fmt(zonalSummary.metadata.entryCount)} ka rekord sa balor · 6 ka lungsod · ${fmt(zonalSummary.metadata.matchedBarangayCount)} ka barangay`,
      recordCount: zonalSummary.metadata.entryCount,
      periodEn: `BIR Snapshot ${zonalSummary.metadata.snapshotDate} (${zonalSummary.metadata.departmentOrders.join(', ')})`,
      periodCeb: `BIR Snapshot ${zonalSummary.metadata.snapshotDate} (${zonalSummary.metadata.departmentOrders.join(', ')})`,
      reviewedAt: '2027-01-01',
      publisher: 'Bureau of Internal Revenue via BetterGov.ph (Dataset 17)',
      license: 'CC0 1.0 Universal',
      viewer: {
        path: '/zonal-values',
        labelEn: 'Open Land Zonal Value Lookup',
        labelCeb: 'Ablihi ang Land Zonal Value Lookup',
      },
      relatedLinks: [
        {
          path: '/barangays',
          labelEn: 'View by Barangay Profile',
          labelCeb: 'Tan-awa matag barangay',
        },
        {
          path: '/services/business',
          labelEn: 'Business & Property Guides',
          labelCeb: 'Giya sa negosyo ug yuta',
        },
      ],
      downloads: [
        download(
          '/data/zonal-values.csv',
          'CSV',
          'BIR Zonal Values CSV',
          'BIR Zonal Values (CSV)'
        ),
        download(
          '/data/zonal-values.json',
          'JSON',
          'BIR Zonal Values JSON',
          'BIR Zonal Values (JSON)'
        ),
      ],
      keywords: [
        'bir',
        'zonal value',
        'zonal values',
        'land value',
        'yuta',
        'real property',
        'amilyar',
        'capital gains',
        'sqm',
        'rdo 79',
        'bettergov',
        'dataset 17',
      ],
    },
    {
      id: 'elections-and-congress',
      category: 'governance',
      titleEn:
        'Siquijor Election Results (2001–2025), Dynasty Indicators & Congress Bills',
      titleCeb:
        'Resulta sa Eleksyon sa Siquijor (2001–2025) ug mga Balaudnon sa Kongreso',
      summaryEn:
        'Historical Siquijor provincial and municipal election winners (2001–2025) and local candidate vote counts (2007–2025) from OpenHalalan (Dataset 25), APC political dynasty & HDI series (Dataset 3), and 100 Siquijor House & Senate bills from Open Congress Data (Dataset 4).',
      summaryCeb:
        'Kasaysayan sa mga midaog sa eleksyon sa Siquijor (2001–2025) ug ihap sa boto (2007–2025) gikan sa OpenHalalan (Dataset 25), mga datos sa APC (Dataset 3), ug 100 ka balaudnon sa Kongreso para sa Siquijor (Dataset 4).',
      metricsEn: `${fmt(elections.metadata.winnerCount)} winners (2001–2025) · ${fmt(elections.metadata.localVoteRowCount)} local vote rows · ${fmt(congressBills.metadata.billCount)} Congress bills`,
      metricsCeb: `${fmt(elections.metadata.winnerCount)} ka midaog (2001–2025) · ${fmt(elections.metadata.localVoteRowCount)} ka rekord sa boto · ${fmt(congressBills.metadata.billCount)} ka balaudnon`,
      recordCount:
        elections.metadata.winnerCount + congressBills.metadata.billCount,
      periodEn: `Elections 2001–2025 · Congress 8th–20th · APC 1997–2013`,
      periodCeb: `Eleksyon 2001–2025 · 8th–20th Congress · APC 1997–2013`,
      reviewedAt: '2027-01-01',
      publisher:
        'OpenHalalan, Ateneo Policy Center & BetterGov.ph (Datasets 25, 3, 4 & 6)',
      license: 'ODbL v1.0 / CC0 1.0',
      viewer: {
        path: '/elections',
        labelEn: 'Open Elections & Congress Tracker',
        labelCeb: 'Ablihi ang Eleksyon ug Kongreso',
      },
      relatedLinks: [
        {
          path: '/data?dataset=officials',
          labelEn: 'Current 2025–2028 Officials',
          labelCeb: 'Kasamtangang Opisyal (2025–2028)',
        },
        {
          path: '/government/transparency/ordinances',
          labelEn: 'Local Ordinances Library',
          labelCeb: 'Mga Lokal nga Ordinansa',
        },
      ],
      downloads: [
        download(
          '/data/election-winners.csv',
          'CSV',
          'Election Winners 2001–2025 CSV',
          'Mga Midaog sa Eleksyon (CSV)'
        ),
        download(
          '/data/election-votes.csv',
          'CSV',
          'Local Candidate Votes 2007–2025 CSV',
          'Ihap sa Boto 2007–2025 (CSV)'
        ),
        download(
          '/data/congress-bills.csv',
          'CSV',
          'Siquijor Congress Bills CSV',
          'Mga Balaudnon sa Kongreso (CSV)'
        ),
        download(
          '/data/elections.json',
          'JSON',
          'Full Elections & APC JSON',
          'Kompletong Datos sa Eleksyon (JSON)',
          'extra'
        ),
        download(
          '/data/congress-bills.json',
          'JSON',
          'Siquijor Congress Bills JSON',
          'Mga Balaudnon sa Kongreso (JSON)',
          'extra'
        ),
      ],
      keywords: [
        'election',
        'elections',
        'eleksyon',
        'piniliay',
        'halalan',
        'openhalalan',
        'comelec',
        'votes',
        'boto',
        'mayor',
        'governor',
        'dynasty',
        'congress',
        'kongreso',
        'bills',
        'balaudnon',
        'house bill',
        'senate bill',
        'bettergov',
        'dataset 25',
        'dataset 4',
      ],
    },
  ];

  const uniqueDataFiles = new Set(
    datasets
      .flatMap(d => d.downloads.map(f => f.href))
      .filter(href => href.startsWith('/data/'))
  );

  const catalog = {
    metadata: {
      title: 'BetterSiquijor Open Data & Local Records Catalog',
      latestReviewedAt: maxDate(datasets.map(d => d.reviewedAt)),
      datasetCount: datasets.length,
      downloadFileCount: uniqueDataFiles.size,
      sourceCount: sourceCatalogue.sourceCount,
      inlineCounts: {
        barangays: census.province.barangayCount,
        officials: officials.officials.length,
        offices: offices.offices.length,
        finances: finances.records.length,
        salaries: salaries.records.length,
        localPayLgus: localPay.governments.length,
      },
    },
    categories: DATA_CATEGORIES,
    datasets,
  };

  mkdirSync('data/derived', { recursive: true });
  const json = await generatedJson(catalog);
  writeFileSync('data/derived/data-catalog.json', json);
  writeFileSync('public/data/data-catalog.json', json);
  console.log(
    `Generated data catalog: ${datasets.length} datasets covering ${uniqueDataFiles.size} downloadable files under /data/.`
  );
}
