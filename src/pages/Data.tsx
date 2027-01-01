import { useSearchParams, Link } from 'react-router';
import { Download, Search as SearchIcon } from 'lucide-react';
import census from '../../data/records/census.json';
import catalog from '../../data/derived/data-catalog.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import DataCatalog from '../components/records/DataCatalog';
import LocalRecordTables, {
  DatasetNavigation,
} from '../components/records/LocalRecordTables';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import { CensusPopulationChart } from '../components/records/DataCharts';

const records = census.municipalities.flatMap(m =>
  m.barangays.map(b => ({
    ...b,
    municipality: m.name,
    municipalitySlug: m.slug,
  }))
);
const fmt = (n: number) => n.toLocaleString('en-PH');

const INLINE_DATASETS = [
  'barangays',
  'officials',
  'offices',
  'finances',
  'salaries',
] as const;

type DatasetView = 'all' | (typeof INLINE_DATASETS)[number];

function resolveDataset(params: URLSearchParams): DatasetView {
  const requested = params.get('dataset');
  if (requested && (INLINE_DATASETS as readonly string[]).includes(requested)) {
    return requested as DatasetView;
  }
  if (
    !requested &&
    (params.has('municipality') || params.has('classification'))
  ) {
    return 'barangays';
  }
  return 'all';
}

export default function Data() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const dataset = resolveDataset(params);

  const query = (params.get('q') || '').slice(0, 120);
  const municipality = params.get('municipality') || '';
  const classification = params.get('classification') || '';
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const rows = records.filter(
    r =>
      (!municipality || r.municipality === municipality) &&
      (!classification || r.classification === classification) &&
      words.every(w =>
        (r.name + ' ' + r.municipality + ' ' + r.psgc).toLowerCase().includes(w)
      )
  );

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.set('dataset', 'barangays');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const seoMeta: Record<DatasetView, { title: string; description: string }> = {
    all: {
      title: copy(
        'Siquijor Open Data & Local Records',
        'Open Data ug Mga Lokal nga Rekord sa Siquijor'
      ),
      description: copy(
        `Browse and download all ${catalog.metadata.datasetCount} verified Siquijor datasets (${catalog.metadata.downloadFileCount} files): barangay boundaries, census, COA audits, DPWH projects, PhilGEPS procurement, BIR zonal values, elections and Congress bills, officials, offices, salaries, PROSIELCO outages, ferries, hotlines, Project NOAH hazards, schools, colleges, OSM maps, and source registers.`,
        `Tan-awa ug i-download ang tanang ${catalog.metadata.datasetCount} ka gisusi nga dataset sa Siquijor (${catalog.metadata.downloadFileCount} ka file): utlanan sa barangay, sensus, audit sa COA, proyekto sa DPWH, PhilGEPS, BIR zonal values, piniliay ug balaudnon, opisyal, opisina, sweldo, PROSIELCO, barko, hotline, Project NOAH, eskwelahan, kolehiyo, mapa sa OSM, ug tinubdan.`
      ),
    },
    barangays: {
      title: copy(
        'Siquijor Barangays & 2024 Population Census',
        'Mga Barangay ug Sensus sa Siquijor (2024)'
      ),
      description: copy(
        `Search all ${census.province.barangayCount} Siquijor barangays across ${census.province.municipalityCount} municipalities with PSA PSGC codes, urban/rural classifications, and 2024 POPCEN populations.`,
        `Pangita sa tanang ${census.province.barangayCount} ka barangay sa ${census.province.municipalityCount} ka lungsod sa Siquijor lakip ang PSA PSGC code, klasipikasyon, ug populasyon sa 2024 POPCEN.`
      ),
    },
    officials: {
      title: copy(
        'Siquijor Provincial & Municipal Officials',
        'Mga Opisyal sa Probinsya ug Lungsod sa Siquijor'
      ),
      description: copy(
        'Search Siquijor’s 71 elected provincial and municipal officials for the 2025–2028 term, office emails, directory dates, and historical ordinance signatories.',
        'Pangita sa 71 ka napiling opisyal sa probinsya ug lungsod sa Siquijor alang sa termino 2025–2028, email sa opisina, petsa sa direktoryo, ug kanhing rekord.'
      ),
    },
    offices: {
      title: copy(
        'Siquijor Government Office Contacts',
        'Kontak sa mga Opisina sa Gobyerno sa Siquijor'
      ),
      description: copy(
        'Search published addresses, telephone numbers, emails, office hours, and Facebook pages for government offices in Siquijor.',
        'Pangita og adres, numero sa telepono, email, oras sa opisina, ug Facebook page sa mga opisina sa gobyerno sa Siquijor.'
      ),
    },
    finances: {
      title: copy(
        'Siquijor Provincial Financial Records & Procurement',
        'Mga Rekord sa Panalapi ug Pagpamalit sa Probinsya sa Siquijor'
      ),
      description: copy(
        'Explore FY 2024 complete receipts and expenditures, FY 2025 cash and receipts extract, PhilGEPS procurement notices, and COA audit records for Siquijor Province.',
        'Susiha ang kita ug gasto sa FY 2024, nadawat sa FY 2025, mga pahibalo sa subasta sa PhilGEPS, ug rekord sa audit sa COA alang sa Probinsya sa Siquijor.'
      ),
    },
    salaries: {
      title: copy(
        'Siquijor salaries and allowances',
        'Mga sweldo ug allowance sa Siquijor'
      ),
      description: copy(
        'Compare provincial and municipal DBM salary schedules, historical COA personnel spending, and individual COA ROSA compensation records in Siquijor.',
        'Itandi ang mga iskedyul sa sweldo sa probinsya ug unom ka lungsod, kanhing gasto sa kawani, ug mga rekord sa COA ROSA sa Siquijor.'
      ),
    },
  };

  return (
    <>
      <SEO
        title={seoMeta[dataset].title}
        description={seoMeta[dataset].description}
      />
      <Section>
        <Breadcrumbs className="mb-5" />
        <Heading>
          {copy(
            'Local records & open data',
            'Mga lokal nga rekord ug open data'
          )}
        </Heading>
        <div className="flex flex-wrap gap-x-5 gap-y-2 mb-5 text-sm">
          <Link className="text-primary-700 underline font-medium" to="/audits">
            {copy('COA Audits & Financials', 'Audit sa COA ug Panalapi')} →
          </Link>
          <Link
            className="text-primary-700 underline font-medium"
            to="/projects"
          >
            {copy('DPWH Projects & Flood Control', 'Mga Proyekto sa DPWH')} →
          </Link>
          <Link
            className="text-primary-700 underline font-medium"
            to="/procurement"
          >
            {copy('PhilGEPS Procurement', 'PhilGEPS ug Subasta')} →
          </Link>
          <Link
            className="text-primary-700 underline font-medium"
            to="/zonal-values"
          >
            {copy('BIR Zonal Values', 'Zonal Value sa BIR')} →
          </Link>
          <Link
            className="text-primary-700 underline font-medium"
            to="/elections"
          >
            {copy('Elections & Congress', 'Piniliay ug Kongreso')} →
          </Link>
          <Link
            className="text-primary-700 underline font-medium"
            to="/government/municipalities/compare"
          >
            {copy('Compare municipalities', 'Itandi ang mga lungsod')} →
          </Link>
          <Link className="text-primary-700 underline font-medium" to="/verify">
            {copy(
              'Help verify missing Siquijor records',
              'Tabangi sa pag-verify sa kulang nga datos'
            )}{' '}
            →
          </Link>
          <Link
            className="text-primary-700 underline font-medium"
            to="/government/sources/catalogue"
          >
            {copy(
              `Source register (${fmt(catalog.metadata.sourceCount)})`,
              `Talaan sa tinubdan (${fmt(catalog.metadata.sourceCount)})`
            )}{' '}
            →
          </Link>
        </div>
        <DatasetNavigation activeDataset={dataset} />
        {dataset === 'all' ? (
          <DataCatalog />
        ) : dataset !== 'barangays' ? (
          <LocalRecordTables dataset={dataset} />
        ) : (
          <>
            <p className="text-gray-700 mb-6">
              {copy(
                'Find your barangay, compare municipality populations, or download the data for your own use.',
                'Pangitaa ang imong barangay, itandi ang populasyon sa mga lungsod, o i-download ang datos para sa imong kaugalingong gamit.'
              )}
            </p>
            <div className="bg-primary-50 border border-primary-200 rounded-lg p-6 mb-8">
              <h2 className="font-semibold text-primary-900 mb-2">
                {copy(
                  'Population and communities',
                  'Populasyon ug mga komunidad'
                )}
              </h2>
              <p className="text-primary-900">
                {copy(
                  `${census.province.municipalityCount} municipalities · ${census.province.barangayCount} barangays · ${fmt(census.province.population)} residents. Population: ${census.metadata.census}, reference date 1 July 2024. Geographic listing on the PSA pages: 31 July 2025.`,
                  `${census.province.municipalityCount} ka lungsod · ${census.province.barangayCount} ka barangay · ${fmt(census.province.population)} ka lumulupyo. Populasyon: ${census.metadata.census} (petsa sa reperensya: 1 Hulyo 2024). Listahan sa PSA: 31 Hulyo 2025.`
                )}
              </p>
              <p className="text-sm text-primary-900 mt-3">
                {copy(
                  'Choose a municipality or search by barangay name to narrow the list, or open the ',
                  'Pili og lungsod o pangita sa ngalan sa barangay, o ablihi ang '
                )}
                <Link
                  to="/barangays"
                  className="font-semibold underline text-primary-900"
                >
                  {copy('Barangay Lookup Hub', 'Pangita og barangay')}
                </Link>
                {copy(
                  ' to see schools, municipal contacts, and hotlines for each barangay.',
                  ' aron makita ang mga eskwelahan, kontak sa munisipyo, ug hotline sa matag barangay.'
                )}
              </p>
            </div>
            <CensusPopulationChart
              activeMunicipality={municipality}
              onSelectMunicipality={m => update('municipality', m)}
            />
            <div className="flex flex-wrap gap-4 mb-8 text-primary-600 font-medium text-sm">
              <a
                className="inline-flex items-center gap-2 underline"
                href="/data/barangays.csv"
                download
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {copy(
                  `Download ${census.province.barangayCount} records (CSV)`,
                  `I-download ang ${census.province.barangayCount} ka rekord (CSV)`
                )}
              </a>
              <a
                className="inline-flex items-center gap-2 underline"
                href="/data/census.json"
                download
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {copy(
                  'Download census data (JSON)',
                  'I-download ang datos sa sensus (JSON)'
                )}
              </a>
              <a
                className="inline-flex items-center gap-2 underline"
                href="/data/census-sources.json"
                download
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {copy(
                  'Download census sources (JSON)',
                  'I-download ang tinubdan sa sensus (JSON)'
                )}
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
              <div>
                <label
                  htmlFor="barangay-query"
                  className="block text-sm font-medium mb-2"
                >
                  {copy(
                    'Barangay, municipality, or PSGC',
                    'Barangay, lungsod, o PSGC'
                  )}
                </label>
                <div className="relative">
                  <SearchIcon
                    aria-hidden="true"
                    className="h-4 w-4 absolute left-3 top-3.5 text-gray-700"
                  />
                  <input
                    id="barangay-query"
                    type="search"
                    value={query}
                    maxLength={120}
                    onChange={e => update('q', e.target.value)}
                    placeholder={copy(
                      'e.g. Poblacion',
                      'pananglitan: Poblacion'
                    )}
                    className="border border-gray-300 rounded-md w-full pl-9 pr-3 py-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="municipality-filter"
                  className="block text-sm font-medium mb-2"
                >
                  {copy('Municipality', 'Lungsod')}
                </label>
                <select
                  id="municipality-filter"
                  value={municipality}
                  onChange={e => update('municipality', e.target.value)}
                  className="border border-gray-300 rounded-md bg-surface w-full px-3 py-3 text-sm"
                >
                  <option value="">
                    {copy('All six municipalities', 'Tanang unom ka lungsod')}
                  </option>
                  {census.municipalities.map(m => (
                    <option key={m.psgc} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="classification-filter"
                  className="block text-sm font-medium mb-2"
                >
                  {copy('PSA classification', 'Klasipikasyon sa PSA')}
                </label>
                <select
                  id="classification-filter"
                  value={classification}
                  onChange={e => update('classification', e.target.value)}
                  className="border border-gray-300 rounded-md bg-surface w-full px-3 py-3 text-sm"
                >
                  <option value="">
                    {copy('Urban and rural', 'Urban ug rural')}
                  </option>
                  <option>Urban</option>
                  <option>Rural</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-3 items-center mb-4">
              <p className="text-sm text-gray-700" role="status">
                {copy(
                  `${rows.length} of ${records.length} barangays · ${fmt(rows.reduce((n, r) => n + r.population, 0))} residents in the selected records`,
                  `${rows.length} sa ${records.length} ka barangay · ${fmt(rows.reduce((n, r) => n + r.population, 0))} ka lumulupyo sa napiling rekord`
                )}
              </p>
              <button
                type="button"
                className="text-primary-600 underline text-sm"
                onClick={() =>
                  setParams({ dataset: 'barangays' }, { replace: true })
                }
              >
                {copy('Clear filters', 'Hawani ang filter')}
              </button>
            </div>
            <div className="overflow-x-auto border border-gray-300 rounded-lg">
              <table className="w-full text-sm text-left">
                <caption className="sr-only">
                  {copy(
                    'Barangay population, municipality, geographic code, and classification',
                    'Populasyon sa barangay, lungsod, kodigo sa lugar, ug klasipikasyon'
                  )}
                </caption>
                <thead className="bg-primary-50 text-gray-900">
                  <tr>
                    <th scope="col" className="p-4">
                      Barangay
                    </th>
                    <th scope="col" className="p-4">
                      {copy('Municipality', 'Lungsod')}
                    </th>
                    <th scope="col" className="p-4">
                      PSGC
                    </th>
                    <th scope="col" className="p-4">
                      {copy('Classification', 'Klasipikasyon')}
                    </th>
                    <th scope="col" className="p-4 text-right">
                      {copy('Population (2024)', 'Populasyon (2024)')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr
                      key={r.psgc}
                      className="border-t border-gray-200 hover:bg-primary-50"
                    >
                      <th scope="row" className="p-4 font-medium">
                        <Link
                          className="text-primary-700 hover:underline"
                          to={`/barangays?barangay=${encodeURIComponent(r.psgc)}`}
                        >
                          {r.name}
                        </Link>
                      </th>
                      <td className="p-4">
                        <Link
                          className="text-primary-600 hover:underline"
                          to={
                            '/government/municipalities/' + r.municipalitySlug
                          }
                        >
                          {r.municipality}
                        </Link>
                      </td>
                      <td className="p-4 whitespace-nowrap font-mono text-xs">
                        {r.psgc}
                      </td>
                      <td className="p-4">{r.classification}</td>
                      <td className="p-4 text-right tabular-nums">
                        {fmt(r.population)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length === 0 ? (
              <p className="p-8 text-center text-gray-700">
                {copy(
                  'No records match these filters. Clear a filter or try another name.',
                  'Walay rekord nga mitugma sa imong filter. Hawani ang filter o sulayi ang laing ngalan.'
                )}
              </p>
            ) : null}
            <div className="mt-8 flex flex-wrap gap-5 text-sm font-medium text-primary-700">
              <Link to="/data" className="underline">
                ←{' '}
                {copy(
                  `Browse all ${catalog.metadata.datasetCount} Siquijor datasets`,
                  `Tan-awa ang tanang ${catalog.metadata.datasetCount} ka dataset sa Siquijor`
                )}
              </Link>
              <Link to="/barangays" className="underline">
                {copy('Open Barangay Lookup Hub', 'Ablihi ang Barangay Hub')} →
              </Link>
            </div>
            <details className="mt-8 border-t border-gray-300 pt-6">
              <summary className="cursor-pointer font-medium text-primary-700">
                {copy('Sources and reference dates', 'Mga tinubdan ug petsa')}
              </summary>
              <p className="text-sm text-gray-700 my-4">
                {copy(
                  `Publisher: ${census.metadata.publisher}. Retrieved ${census.metadata.retrievedOn}. The tables retain PSA's published names, codes, classifications, and population figures. No missing population values were filled or estimated. Data licensed ${census.metadata.license}; reformatted as local tables, CSV, and JSON.`,
                  `Tigpatik: ${census.metadata.publisher} (gikuha niadtong ${census.metadata.retrievedOn}). Gipabilin ang opisyal nga ngalan, kodigo, klasipikasyon, ug populasyon gikan sa PSA. Lisensya: ${census.metadata.license}.`
                )}
              </p>
              <ul className="space-y-2 text-sm">
                {census.municipalities.map(m => (
                  <li key={m.psgc}>
                    <a
                      className="text-primary-600 underline"
                      href={m.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      PSA: {m.name}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="text-sm mt-4">
                <a
                  className="text-primary-600 underline"
                  href={census.metadata.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {census.metadata.license} license
                </a>
              </p>
            </details>
          </>
        )}
      </Section>
    </>
  );
}
