import { lazy } from 'react';
import { Download, ExternalLink, Search as SearchIcon } from 'lucide-react';
import Report from '../Report';
import { formatTime } from '../../lib/formatTime';
import { useSearchParams, Link } from 'react-router';
import catalog from '../../../data/derived/data-catalog.json';
import officials from '../../../data/records/officials.json';
import offices from '../../../data/records/offices.json';
import finances from '../../../data/records/financial-records.json';
import { useLanguage } from '../../hooks/useLanguage';
import { FinancialBreakdownChart } from './DataCharts';

const SalaryRecords = lazy(() => import('./SalaryRecords'));

const localDatasets = [
  {
    id: 'all',
    label: 'All datasets',
    count: catalog.metadata.datasetCount,
    to: '/data',
  },
  {
    id: 'barangays',
    label: 'Barangays',
    count: catalog.metadata.inlineCounts.barangays,
    to: '/data?dataset=barangays',
  },
  {
    id: 'officials',
    label: 'Officials',
    count: officials.officials.length,
    to: '/data?dataset=officials',
  },
  {
    id: 'offices',
    label: 'Offices',
    count: offices.offices.length,
    to: '/data?dataset=offices',
  },
  {
    id: 'finances',
    label: 'Financial records',
    count: finances.records.length,
    to: '/data?dataset=finances',
  },
  {
    id: 'salaries',
    label: 'Salaries and allowances',
    to: '/data?dataset=salaries',
  },
];

export function DatasetNavigation({
  activeDataset,
}: {
  activeDataset?: string;
}) {
  const { copy, label } = useLanguage();
  const [params] = useSearchParams();
  const selected = activeDataset || params.get('dataset') || 'all';
  return (
    <nav
      aria-label={copy('Local dataset', 'Lokal nga dataset')}
      className="flex flex-wrap gap-2.5 mb-7"
    >
      {localDatasets.map(d => (
        <Link
          key={d.id}
          to={d.to}
          aria-current={selected === d.id ? 'page' : undefined}
          className={`border rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
            selected === d.id
              ? 'bg-primary-600 text-white border-primary-600'
              : 'border-gray-300 text-primary-700 bg-surface hover:bg-primary-50'
          }`}
        >
          {label(d.label)}
          {d.count !== undefined && ` (${d.count})`}
        </Link>
      ))}
    </nav>
  );
}

const td = 'p-4 align-top';

function FilterInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { copy } = useLanguage();
  return (
    <div className="max-w-lg mb-5">
      <label htmlFor="record-query" className="block font-medium text-sm mb-2">
        {copy('Search these records', 'Pangita niining mga rekord')}
      </label>
      <div className="relative">
        <SearchIcon
          aria-hidden="true"
          className="h-4 w-4 absolute left-3 top-3.5 text-gray-600"
        />
        <input
          id="record-query"
          type="search"
          value={value}
          maxLength={120}
          onChange={e => onChange(e.target.value)}
          className="border border-gray-300 w-full rounded-md pl-9 pr-3 py-3 text-sm"
          placeholder={
            placeholder ||
            copy(
              'Search a name, office, or record…',
              'Pangita og ngalan, opisina, o rekord…'
            )
          }
        />
      </div>
    </div>
  );
}

export default function LocalRecordTables({ dataset }: { dataset: string }) {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').slice(0, 120);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (value: string) =>
    words.every(w => value.toLowerCase().includes(w));

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  if (dataset === 'salaries') return <SalaryRecords />;

  if (dataset === 'officials') {
    const rows = officials.officials.filter(o =>
      matches(
        [
          o.name,
          o.role,
          o.municipality,
          o.officeEmail,
          'historicalContext' in o ? o.historicalContext : '',
        ]
          .filter(Boolean)
          .join(' ')
      )
    );
    const historicalGroups = officials.historicalRecords || [];
    return (
      <>
        <h2 className="text-2xl font-bold mb-3">
          {copy(
            'Provincial and municipal officials',
            'Mga opisyal sa probinsya ug lungsod'
          )}
        </h2>
        <p className="text-gray-700 mb-5 max-w-3xl">
          {copy(
            `DILG directory for the ${officials.sourceTerm} term (snapshot February 2026) and House representative from DBM’s 2026 directory. Looking for Punong Barangays? Browse the `,
            `Direktoryo sa DILG alang sa termino ${officials.sourceTerm} (snapshot Pebrero 2026) ug representante sa Kongreso gikan sa DBM 2026. Nangita og Punong Barangay? Tan-awa ang `
          )}
          <Link
            to="/government/departments/barangay-officials"
            className="text-primary-700 underline font-medium"
          >
            {copy('Barangay Officials Directory', 'Mga opisyal sa barangay')}
          </Link>
          .
        </p>
        <FilterInput
          value={q}
          onChange={v => updateParam('q', v)}
          placeholder={copy(
            'Search official name, role, or municipality…',
            'Pangita og ngalan, posisyon, o lungsod…'
          )}
        />
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4 text-sm">
          <p role="status" className="text-gray-700">
            {copy(
              `${rows.length} of ${officials.officials.length} officials`,
              `${rows.length} sa ${officials.officials.length} ka opisyal`
            )}
          </p>
          {q && (
            <button
              type="button"
              onClick={() => updateParam('q', '')}
              className="text-primary-700 underline"
            >
              {copy('Clear search', 'Hawani ang pagpangita')}
            </button>
          )}
        </div>
        <div className="overflow-x-auto border border-gray-300 rounded-lg">
          <table className="w-full text-sm text-left">
            <caption className="sr-only">
              {copy('Government officials', 'Mga opisyal sa gobyerno')}
            </caption>
            <thead className="bg-primary-50">
              <tr>
                {[
                  copy('Name', 'Ngalan'),
                  copy('Office', 'Posisyon'),
                  copy('Municipality / scope', 'Lungsod / sakop'),
                  copy('Office email', 'Email sa opisina'),
                  copy('Directory date', 'Petsa sa direktoryo'),
                ].map(h => (
                  <th key={h} className={td} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((o, i) => (
                <tr
                  key={o.role + o.name + i}
                  className="border-t border-gray-200 hover:bg-primary-50/40"
                >
                  <th scope="row" className={td + ' font-medium'}>
                    {o.name}
                    {'historicalContext' in o && o.historicalContext && (
                      <p className="text-xs font-normal text-gray-600 mt-1 max-w-md">
                        {o.historicalContext}
                      </p>
                    )}
                    <Report record={o.name + ' · ' + o.role} />
                  </th>
                  <td className={td}>{o.role}</td>
                  <td className={td}>
                    {o.municipality ||
                      copy('Province of Siquijor', 'Probinsya sa Siquijor')}
                  </td>
                  <td className={td + ' break-all'}>
                    {o.officeEmail ? (
                      <a
                        className="text-primary-600 underline"
                        href={'mailto:' + o.officeEmail}
                      >
                        {o.officeEmail}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className={td + ' whitespace-nowrap font-mono text-xs'}>
                    {o.sourceAsOf}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <p className="p-8 text-center text-gray-700">
            {copy(
              'No officials match your search.',
              'Walay opisyal nga mitugma sa imong gipangita.'
            )}
          </p>
        )}
        {historicalGroups.map(group => (
          <details
            key={group.id}
            className="mt-6 border border-gray-300 rounded-lg bg-gray-50 p-4"
          >
            <summary className="cursor-pointer font-semibold text-gray-900">
              {group.title} ({group.asOf})
            </summary>
            <p className="text-sm text-gray-700 mt-2 mb-3">{group.note}</p>
            <div className="overflow-x-auto bg-surface border border-gray-200 rounded-md">
              <table className="w-full text-sm text-left">
                <thead className="bg-primary-50">
                  <tr>
                    <th className="p-3" scope="col">
                      {copy('Name', 'Ngalan')}
                    </th>
                    <th className="p-3" scope="col">
                      {copy('Role', 'Posisyon')} ({group.asOf})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {group.signatories.map(s => (
                    <tr
                      key={s.name + s.role}
                      className="border-t border-gray-200"
                    >
                      <td className="p-3 font-medium">{s.name}</td>
                      <td className="p-3">{s.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-4 mt-3 text-sm">
              <Link
                to="/government/transparency/san-juan-ordinance-2016-15"
                className="text-primary-600 underline"
              >
                {copy(
                  'Read Ordinance No. 2016-15 & Capilay Spring Park advisory →',
                  'Basaha ang Ordinansa Blg. 2016-15 ug pahibalo sa Capilay Spring Park →'
                )}
              </Link>
              <a
                href={group.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 underline"
              >
                {copy(
                  'Original Municipal Government of San Juan post ↗',
                  'Orihinal nga post sa Munisipyo sa San Juan ↗'
                )}
              </a>
            </div>
          </details>
        ))}
        <div className="flex flex-wrap gap-5 mt-6 text-sm font-medium text-primary-700">
          <a
            href="/data/officials.json"
            download
            className="inline-flex items-center gap-1.5 underline"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Download officials JSON', 'I-download ang opisyal (JSON)')}
          </a>
          <a
            href="/data/officials-sources.json"
            download
            className="inline-flex items-center gap-1.5 underline"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Download sources JSON', 'I-download ang tinubdan (JSON)')}
          </a>
          <Link
            to="/government/departments/provincial-officials"
            className="underline"
          >
            {copy('Officials and source notes', 'Mga opisyal ug tinubdan')} →
          </Link>
          <Link to="/data" className="underline">
            ← {copy('All datasets', 'Tanang dataset')}
          </Link>
        </div>
      </>
    );
  }

  if (dataset === 'offices') {
    const rows = offices.offices.filter(o =>
      matches(
        [
          o.office,
          o.scope,
          o.address,
          'hours' in o ? o.hours : null,
          o.email,
          'facebook' in o ? o.facebook : null,
          ...o.phones,
        ]
          .filter(Boolean)
          .join(' ')
      )
    );
    return (
      <>
        <h2 className="text-2xl font-bold mb-3">
          {copy('Office contact directory', 'Direktoryo sa kontak sa opisina')}
        </h2>
        <p className="text-gray-700 mb-5 max-w-3xl">
          {copy(
            `Published office addresses, telephone lines, emails, and office hours (last reviewed ${offices.reviewedAt}). For 24/7 emergency response numbers, open `,
            `Gipublikar nga adres, numero sa telepono, email, ug oras sa opisina (kataposang gisusi ${offices.reviewedAt}). Para sa 24/7 nga numero sa emerhensiya, ablihi ang `
          )}
          <Link
            to="/hotlines"
            className="text-primary-700 underline font-medium"
          >
            {copy('Emergency Hotlines', 'Mga Numero sa Emerhensiya')}
          </Link>
          .
        </p>
        <FilterInput
          value={q}
          onChange={v => updateParam('q', v)}
          placeholder={copy(
            'Search office, municipality, phone, or email…',
            'Pangita og opisina, lungsod, telepono, o email…'
          )}
        />
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4 text-sm">
          <p role="status" className="text-gray-700">
            {copy(
              `${rows.length} of ${offices.offices.length} offices`,
              `${rows.length} sa ${offices.offices.length} ka opisina`
            )}
          </p>
          {q && (
            <button
              type="button"
              onClick={() => updateParam('q', '')}
              className="text-primary-700 underline"
            >
              {copy('Clear search', 'Hawani ang pagpangita')}
            </button>
          )}
        </div>
        <div className="overflow-x-auto border border-gray-300 rounded-lg">
          <table className="w-full text-sm text-left">
            <caption className="sr-only">
              {copy('Siquijor office contacts', 'Mga kontak sa opisina')}
            </caption>
            <thead className="bg-primary-50">
              <tr>
                {[
                  copy('Office', 'Opisina'),
                  copy('Address & hours', 'Adres ug oras'),
                  copy('Telephone', 'Telepono'),
                  copy('Email / Online', 'Email / Online'),
                ].map(h => (
                  <th key={h} className={td} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(o => {
                const facebook =
                  'facebook' in o && typeof o.facebook === 'string'
                    ? o.facebook
                    : null;
                const hours =
                  'hours' in o && typeof o.hours === 'string' ? o.hours : null;
                return (
                  <tr
                    key={o.id}
                    className="border-t border-gray-200 hover:bg-primary-50/40"
                  >
                    <th scope="row" className={td + ' font-medium min-w-48'}>
                      <div>{o.office}</div>
                      {o.scope && (
                        <div className="text-xs font-normal text-gray-600 mt-0.5">
                          {o.scope}
                        </div>
                      )}
                      <Report record={o.office + ' · ' + o.id} />
                    </th>
                    <td className={td}>
                      {o.address || '—'}
                      {hours ? (
                        <div className="text-xs text-gray-600 mt-1">
                          {copy('Hours:', 'Oras:')} {hours}
                        </div>
                      ) : null}
                    </td>
                    <td className={td + ' whitespace-nowrap'}>
                      {o.phones.length ? o.phones.join('; ') : '—'}
                    </td>
                    <td className={td + ' break-all'}>
                      {o.email || facebook ? (
                        <div className="space-y-1">
                          {o.email ? (
                            <div>
                              <a
                                className="text-primary-600 underline"
                                href={'mailto:' + o.email}
                              >
                                {o.email}
                              </a>
                            </div>
                          ) : null}
                          {facebook ? (
                            <div>
                              <a
                                className="text-primary-600 underline break-normal"
                                href={facebook}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {copy('Facebook page ↗', 'Facebook page ↗')}
                              </a>
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <p className="p-8 text-center text-gray-700">
            {copy(
              'No offices match your search.',
              'Walay opisina nga mitugma sa imong gipangita.'
            )}
          </p>
        )}
        <div className="flex flex-wrap gap-5 mt-6 text-sm font-medium text-primary-700">
          <a
            href="/data/offices.json"
            download
            className="inline-flex items-center gap-1.5 underline"
          >
            <Download className="size-4" aria-hidden="true" />
            {copy('Download office JSON', 'I-download ang mga opisina (JSON)')}
          </a>
          <Link
            to="/government/departments/office-directory"
            className="underline"
          >
            {copy(
              'Office details and source dates',
              'Detalye ug petsa sa mga opisina'
            )}{' '}
            →
          </Link>
          <Link to="/data" className="underline">
            ← {copy('All datasets', 'Tanang dataset')}
          </Link>
        </div>
      </>
    );
  }

  // Financial records (all 8 records: FY 2024 SRE, FY 2025 page-1 extract, 5 PhilGEPS notices, 1 COA audit entry)
  const statement2024 = finances.records.find(
    r => r.recordType === 'statement-of-receipts-and-expenditures'
  );
  const extract2025 = finances.records.find(
    r => r.id === 'siquijor-provincial-sre-2025-page1'
  );
  const notices = finances.records.filter(
    r => r.recordType === 'procurement-notice'
  );
  const audits = finances.records.filter(
    r => r.recordType === 'audit-catalogue-entry'
  );

  const activePeriod = params.get('period') === '2025' ? '2025' : '2024';
  const activeStatement = activePeriod === '2025' ? extract2025 : statement2024;
  const allMetrics = activeStatement?.metrics || [];
  const metrics = allMetrics.filter(m =>
    matches(m.label + ' ' + m.section + ' ' + m.sourceValue)
  );
  const matchingNotices = notices.filter(r =>
    matches(
      [r.referenceNumber, r.title, r.published, r.closingDate, r.sourceStatus]
        .filter(Boolean)
        .join(' ')
    )
  );

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
        <h2 className="text-2xl font-bold">
          {copy('Provincial finances', 'Panalapi sa probinsya')}
        </h2>
        <a
          href="https://budget.bettersiquijor.org"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 underline"
        >
          {copy(
            'Explore national budget allocations (budget.bettersiquijor.org)',
            'Tan-awa ang nasodnong badyet (budget.bettersiquijor.org)'
          )}
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>

      <p className="text-gray-700 mb-4 max-w-3xl">
        {copy(
          `Showing all ${finances.records.length} verified provincial records: the FY 2024 complete Statement of Receipts & Expenditures (${statement2024?.metrics?.length ?? 50} measures), the FY 2025 page-1 cash & receipts extract (${extract2025?.metrics?.length ?? 24} measures), ${notices.length} PhilGEPS procurement notices, and ${audits.length} COA audit catalogue entry.`,
          `Gipakita ang tanang ${finances.records.length} ka gisusi nga rekord sa panalapi sa probinsya: kompletong taho sa FY 2024 (${statement2024?.metrics?.length ?? 50} ka sukdanan), FY 2025 page-1 extract (${extract2025?.metrics?.length ?? 24} ka sukdanan), ${notices.length} ka pahibalo sa subasta sa PhilGEPS, ug ${audits.length} ka katalogo sa audit sa COA.`
        )}
      </p>

      <div className="flex flex-wrap gap-2 mb-5 text-xs">
        <Link
          to="/audits"
          className="rounded-full border border-primary-300 bg-primary-50 px-3 py-1 font-semibold text-primary-800 hover:bg-primary-100"
        >
          {copy(
            'Full COA Audits & Multi-Year LGU Financials (2002–2025) →',
            'Kompletong Audit sa COA ug Panalapi (2002–2025) →'
          )}
        </Link>
        <Link
          to="/procurement"
          className="rounded-full border border-primary-300 bg-primary-50 px-3 py-1 font-semibold text-primary-800 hover:bg-primary-100"
        >
          {copy(
            'Full PhilGEPS Procurement Archive (12,048 awards) →',
            'Kompletong Arkibo sa PhilGEPS (12,048 ka award) →'
          )}
        </Link>
        <Link
          to="/projects"
          className="rounded-full border border-primary-300 bg-primary-50 px-3 py-1 font-semibold text-primary-800 hover:bg-primary-100"
        >
          {copy(
            'DPWH Projects & Flood Control (762) →',
            'Mga Proyekto sa DPWH (762) →'
          )}
        </Link>
        <Link
          to="/zonal-values"
          className="rounded-full border border-primary-300 bg-primary-50 px-3 py-1 font-semibold text-primary-800 hover:bg-primary-100"
        >
          {copy(
            'BIR Zonal Values (4,584 zones) →',
            'BIR Zonal Values (4,584 ka zona) →'
          )}
        </Link>
      </div>

      {/* Period switcher for SRE statements */}
      <div
        role="tablist"
        aria-label={copy(
          'Financial statement period',
          'Tuig sa taho sa panalapi'
        )}
        className="flex flex-wrap gap-2 mb-6 border-b border-gray-300 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activePeriod === '2024'}
          onClick={() => updateParam('period', '')}
          className={`rounded-md px-3.5 py-2 text-sm font-semibold border transition-colors ${
            activePeriod === '2024'
              ? 'bg-primary-600 text-white border-primary-600'
              : 'bg-surface text-primary-700 border-gray-300 hover:bg-primary-50'
          }`}
        >
          {copy(
            `FY 2024 Complete Statement (${statement2024?.metrics?.length ?? 50})`,
            `FY 2024 Kompletong Taho (${statement2024?.metrics?.length ?? 50})`
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activePeriod === '2025'}
          onClick={() => updateParam('period', '2025')}
          className={`rounded-md px-3.5 py-2 text-sm font-semibold border transition-colors ${
            activePeriod === '2025'
              ? 'bg-primary-600 text-white border-primary-600'
              : 'bg-surface text-primary-700 border-gray-300 hover:bg-primary-50'
          }`}
        >
          {copy(
            `FY 2025 Cash & Receipts Extract (${extract2025?.metrics?.length ?? 24})`,
            `FY 2025 Nadawat ug Salapi (${extract2025?.metrics?.length ?? 24})`
          )}
        </button>
      </div>

      {activePeriod === '2024' ? (
        <>
          <h3 className="text-xl font-semibold mb-3">
            {copy('Complete statement, FY 2024', 'Kompletong taho, FY 2024')}
          </h3>
          <p className="text-gray-700 mb-5 text-sm">
            {copy(
              'Reported receipts, expenditures and cash balances for the Provincial Government of Siquijor. Amounts are in million Philippine pesos, Financial year: 2024. Source: DBM BESF 2026, Table F.10.',
              'Gireport nga kita, gasto, ug balanse sa salapi sa Probinsya sa Siquijor. Ang kantidad anaa sa milyon ka pesos, FY 2024. Tinubdan: DBM BESF 2026, Table F.10.'
            )}
          </p>
          <FinancialBreakdownChart />
        </>
      ) : (
        <div className="mb-6">
          <h3 className="text-xl font-semibold mb-3">
            {copy(
              'Provincial cash and receipts extract, FY 2025 (Page 1 only)',
              'Salapi ug mga nadawat sa probinsya, FY 2025 (Panid 1 lamang)'
            )}
          </h3>
          <div className="rounded-lg border border-warning-300 bg-warning-50 p-4 text-sm text-gray-900">
            <p className="font-semibold mb-1">
              {copy(
                'Source scope note (DBM BESF 2027, Table F.10, printed p. 586)',
                'Mubo nga sulat sa tinubdan (DBM BESF 2027, Table F.10, panid 586)'
              )}
            </p>
            <p>
              {copy(
                'Only the 24 explicitly labelled 2025 opening cash and receipt values on page 1 are reproduced here. Its continuation page in the DBM PDF is headed “2024 (Continuation)” and is intentionally kept separate rather than merged into a 2025 total.',
                'Ang 24 lang ka klarong gimarkahan nga 2025 nga balanse ug nadawat sa panid 1 ang gipakita dinhi. Ang sunod nga panid sa DBM PDF adunay ulohan nga “2024 (Continuation)” busa wala kini gisagol.'
              )}
            </p>
          </div>
        </div>
      )}

      <FilterInput
        value={q}
        onChange={v => updateParam('q', v)}
        placeholder={copy(
          'Search financial measures or procurement notices…',
          'Pangita og sukdanan sa panalapi o subasta…'
        )}
      />
      <p role="status" className="text-sm text-gray-700 mb-4">
        {copy(
          `${metrics.length} of ${allMetrics.length} financial measures (FY ${activePeriod})`,
          `${metrics.length} sa ${allMetrics.length} ka sukdanan sa panalapi (FY ${activePeriod})`
        )}
      </p>
      <div className="overflow-x-auto border border-gray-300 rounded-lg">
        <table className="w-full text-sm text-left">
          <caption className="sr-only">
            {copy(
              `FY ${activePeriod} provincial financial measures in million Philippine pesos`,
              `Mga sukdanan sa panalapi sa probinsya sa FY ${activePeriod} (milyon ka pesos)`
            )}
          </caption>
          <thead className="bg-primary-50">
            <tr>
              <th scope="col" className={td}>
                {copy('Measure', 'Sukdanan')}
              </th>
              <th scope="col" className={td}>
                {copy('Section', 'Seksyon')}
              </th>
              <th scope="col" className={td + ' text-right'}>
                {copy('PHP million', 'Milyon PHP')}
              </th>
            </tr>
          </thead>
          <tbody>
            {metrics.map(m => (
              <tr
                key={m.key}
                className="border-t border-gray-200 hover:bg-primary-50/40"
              >
                <th scope="row" className={td + ' font-medium'}>
                  {m.label}
                </th>
                <td className={td}>{m.section}</td>
                <td className={td + ' text-right font-mono tabular-nums'}>
                  {m.sourceValue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {metrics.length === 0 && (
        <p className="p-6 text-center text-sm text-gray-700">
          {copy(
            'No financial measures match your search.',
            'Walay sukdanan sa panalapi nga mitugma sa imong gipangita.'
          )}
        </p>
      )}

      {/* Procurement notices */}
      <h3 className="text-xl font-semibold mt-8 mb-2">
        {copy(
          `Provincial procurement notices (${matchingNotices.length} of ${notices.length})`,
          `Mga pahibalo sa pagpamalit sa probinsya (${matchingNotices.length} sa ${notices.length})`
        )}
      </h3>
      <p className="text-gray-700 text-sm mb-4">
        {copy(
          'ABC is the approved budget ceiling for a notice, not a paid or awarded contract amount. All closing dates below have passed.',
          'Ang ABC mao ang giaprobahang kisame sa badyet, dili ang aktuwal nga gibayad nga kontrata. Nahuman na ang tanang deadline sa ubos.'
        )}
      </p>
      <div className="overflow-x-auto border border-gray-300 rounded-lg">
        <table className="w-full text-sm text-left">
          <caption className="sr-only">
            {copy(
              'Published provincial procurement notices',
              'Gipublikar nga pahibalo sa pagpamalit sa probinsya'
            )}
          </caption>
          <thead className="bg-primary-50">
            <tr>
              {[
                copy('Reference', 'Reperensya'),
                copy('Notice', 'Pahibalo'),
                copy('Status', 'Kahimtang'),
                copy('Published', 'Gipublikar'),
                copy('Closing (PH time)', 'Kataposan (Oras sa PH)'),
                copy('ABC (PHP)', 'ABC (PHP)'),
              ].map(h => (
                <th scope="col" key={h} className={td}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matchingNotices.map(r => (
              <tr
                key={r.id}
                className="border-t border-gray-200 hover:bg-primary-50/40"
              >
                <th
                  scope="row"
                  className={td + ' font-medium font-mono text-xs'}
                >
                  {r.referenceNumber}
                </th>
                <td className={td}>
                  <div>{r.title}</div>
                  {r.localDocument && (
                    <a
                      href={r.localDocument}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary-700 underline"
                    >
                      {copy(
                        'Archived notice JSON ↗',
                        'Arkibong pahibalo JSON ↗'
                      )}
                    </a>
                  )}
                </td>
                <td className={td + ' whitespace-nowrap'}>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      r.sourceStatus === 'Awarded'
                        ? 'bg-success-50 text-success-800 border border-success-200'
                        : 'bg-gray-100 text-gray-800 border border-gray-300'
                    }`}
                  >
                    {r.sourceStatus || '—'}
                  </span>
                </td>
                <td className={td + ' whitespace-nowrap font-mono text-xs'}>
                  {r.published}
                </td>
                <td className={td + ' whitespace-nowrap font-mono text-xs'}>
                  {r.closingDate}
                  {r.closingTime && <div>{formatTime(r.closingTime)}</div>}
                </td>
                <td
                  className={td + ' text-right whitespace-nowrap tabular-nums'}
                >
                  {r.abcPesos?.toLocaleString('en-PH', {
                    minimumFractionDigits: 2,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* COA Audit Catalogue Entries */}
      {audits.length > 0 && (
        <section className="mt-8">
          <h3 className="text-xl font-semibold mb-3">
            {copy(
              'Commission on Audit (COA) catalogue entry',
              'Rekord sa katalogo sa Commission on Audit (COA)'
            )}
          </h3>
          <div className="space-y-3">
            {audits.map(a => (
              <div
                key={a.id}
                className="rounded-lg border border-gray-300 bg-gray-50 p-4 text-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-semibold text-gray-900">{a.title}</h4>
                  <span className="text-xs font-mono text-gray-600">
                    {copy('Period:', 'Tuig:')} {a.period}
                    {'sourceFileSize' in a && a.sourceFileSize
                      ? ` · ${a.sourceFileSize}`
                      : ''}
                  </span>
                </div>
                {'catalogueDescription' in a && a.catalogueDescription && (
                  <p className="mt-1 text-gray-800">{a.catalogueDescription}</p>
                )}
                {'notes' in a && Array.isArray(a.notes) && a.notes[0] && (
                  <p className="mt-2 text-xs text-gray-700">{a.notes[0]}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-primary-700">
                  <a
                    href={a.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline"
                  >
                    {copy('COA catalogue listing', 'Listahan sa COA')}
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                  <Link
                    to="/government/transparency/audit-reports"
                    className="underline"
                  >
                    {copy(
                      'Audit catalogue details →',
                      'Detalye sa audit catalogue →'
                    )}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-5 mt-8 text-sm font-medium text-primary-700">
        <a
          href="/data/financial-records.json"
          download
          className="inline-flex items-center gap-1.5 underline"
        >
          <Download className="size-4" aria-hidden="true" />
          {copy(
            'Download financial records JSON',
            'I-download ang panalapi (JSON)'
          )}
        </a>
        <a
          href="/data/financial-sources.json"
          download
          className="inline-flex items-center gap-1.5 underline"
        >
          <Download className="size-4" aria-hidden="true" />
          {copy('Download sources JSON', 'I-download ang tinubdan (JSON)')}
        </a>
        <a
          href="/documents/siquijor-finance-sre-2024-dbm-besf2026-f10.pdf"
          className="inline-flex items-center gap-1.5 underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Download className="size-4" aria-hidden="true" />
          {copy('FY 2024 statement (PDF)', 'FY 2024 taho (PDF)')}
        </a>
        <a
          href="/documents/siquijor-finance-sre-2025-receipts-dbm-besf2027-f10.pdf"
          className="inline-flex items-center gap-1.5 underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Download className="size-4" aria-hidden="true" />
          {copy('FY 2025 page-1 extract (PDF)', 'FY 2025 panid-1 (PDF)')}
        </a>
        <Link to="/government/transparency/procurement" className="underline">
          {copy('Full procurement details', 'Detalye sa pagpamalit')} →
        </Link>
        <Link to="/data" className="underline">
          ← {copy('All datasets', 'Tanang dataset')}
        </Link>
      </div>
    </>
  );
}
