import { useSearchParams, Link } from 'react-router';
import { Download, Search as SearchIcon } from 'lucide-react';
import census from '../../data/records/census.json';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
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

export default function Data() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const requestedDataset = params.get('dataset') || 'barangays';
  const dataset = [
    'barangays',
    'officials',
    'offices',
    'finances',
    'salaries',
  ].includes(requestedDataset)
    ? requestedDataset
    : 'barangays';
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
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  return (
    <>
      <SEO
        title={
          dataset === 'salaries'
            ? copy(
                'Siquijor salaries and allowances',
                'Mga sweldo ug allowance sa Siquijor'
              )
            : copy('Local records', 'Mga lokal nga rekord')
        }
        description={copy(
          'Find Siquijor barangays, officials, office contacts, salaries and provincial financial records.',
          'Pangita og mga barangay, opisyal, kontak sa opisina, sweldo ug rekord sa panalapi sa probinsya sa Siquijor.'
        )}
      />
      <Section>
        <Breadcrumbs className="mb-8" />
        <Heading>{copy('Local records', 'Mga lokal nga rekord')}</Heading>
        <div className="flex flex-wrap gap-5 mb-4">
          <Link
            className="text-primary-700 underline"
            to="/government/municipalities/compare"
          >
            {copy('Compare municipalities', 'Itandi ang mga lungsod')} →
          </Link>
          <Link className="text-primary-700 underline" to="/verify">
            {copy(
              'Help verify missing Siquijor records',
              'Tabangi sa pag-verify sa kulang nga datos'
            )}{' '}
            →
          </Link>
        </div>
        <DatasetNavigation />
        {dataset !== 'barangays' ? (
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
                  `6 municipalities · 134 barangays · ${fmt(census.province.population)} residents. Population: 2024 POPCEN, reference date 1 July 2024. Geographic listing on the PSA pages: 31 July 2025.`,
                  `6 ka lungsod · 134 ka barangay · ${fmt(census.province.population)} ka lumulupyo. Populasyon: 2024 POPCEN (petsa sa reperensya: 1 Hulyo 2024). Listahan sa PSA: 31 Hulyo 2025.`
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
            <div className="flex flex-wrap gap-4 mb-8 text-primary-600 font-medium">
              <a
                className="inline-flex items-center gap-2 underline"
                href="/data/barangays.csv"
                download
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {copy(
                  'Download 134 records (CSV)',
                  'I-download ang 134 ka rekord (CSV)'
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
                  className="border border-gray-300 rounded-md bg-white w-full px-3 py-3 text-sm"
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
                  className="border border-gray-300 rounded-md bg-white w-full px-3 py-3 text-sm"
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
                className="text-primary-600 underline text-sm"
                onClick={() => setParams({}, { replace: true })}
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
                      <td className="p-4 text-right">{fmt(r.population)}</td>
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
            <div className="mt-10">
              <Heading level={2}>
                {copy('More about Siquijor', 'Dugang pa bahin sa Siquijor')}
              </Heading>
              <ul className="space-y-3 text-primary-600">
                <li>
                  <Link to="/government/departments/provincial-officials">
                    {copy(
                      'Provincial and municipal officials',
                      'Mga opisyal sa probinsya ug lungsod'
                    )}{' '}
                    →
                  </Link>
                </li>
                <li>
                  <Link to="/government/departments/office-directory">
                    {copy('Office contacts', 'Kontak sa opisina')} →
                  </Link>
                </li>
                <li>
                  <Link to="/government/transparency">
                    {copy(
                      'Financial disclosures and procurement records',
                      'Mga rekord sa panalapi ug pagpamalit'
                    )}{' '}
                    →
                  </Link>
                </li>
                <li>
                  <Link to="/map">
                    {copy(
                      'Unified Siquijor island map (all facilities & waterways)',
                      'Hiniusa nga mapa sa Siquijor (tanang pasilidad ug suba)'
                    )}{' '}
                    →
                  </Link>
                </li>
                <li>
                  <Link to="/hazards">
                    {copy(
                      'Project NOAH natural hazard maps (landslide & storm surge SSA 1–4)',
                      'Mapa sa peligro gikan sa Project NOAH (landslide ug storm surge SSA 1–4)'
                    )}{' '}
                    →
                  </Link>
                </li>
                <li>
                  <Link to="/waterways">
                    {copy(
                      'Siquijor waterways & water bodies map (1,058 OSM features)',
                      'Mapa sa mga suba ug busay sa Siquijor (1,058 ka feature sa OSM)'
                    )}{' '}
                    →
                  </Link>
                </li>
                <li>
                  <Link to="/services">
                    {copy(
                      'Service requirements and procedures',
                      'Mga kinahanglanon ug lakang sa serbisyo'
                    )}{' '}
                    →
                  </Link>
                </li>
              </ul>
            </div>
          </>
        )}
        {dataset === 'barangays' ? (
          <details className="mt-8 border-t border-gray-300 pt-6">
            <summary className="cursor-pointer font-medium text-primary-700">
              {copy('Sources and reference dates', 'Mga tinubdan ug petsa')}
            </summary>
            <p className="text-sm text-gray-700 my-4">
              {copy(
                "Publisher: Philippine Statistics Authority. Retrieved 17 November 2026. The tables retain PSA's published names, codes, classifications, and population figures. No missing population values were filled or estimated. Data licensed CC BY 4.0; reformatted as local tables, CSV, and JSON.",
                'Tigpatik: Philippine Statistics Authority (gikuha niadtong 17 Nobiyembre 2026). Gipabilin ang opisyal nga ngalan, kodigo, klasipikasyon, ug populasyon gikan sa PSA. Lisensya: CC BY 4.0.'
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
                    PSA: {m.name}{' '}
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-sm mt-4">
              <a
                className="text-primary-600 underline"
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener noreferrer"
              >
                CC BY 4.0 license
              </a>
            </p>
          </details>
        ) : null}
      </Section>
    </>
  );
}
