import { lazy } from 'react';
import Report from '../Report';
import { formatTime } from '../../lib/formatTime';
import { useSearchParams, Link } from 'react-router';
import officials from '../../../data/records/officials.json';
import offices from '../../../data/records/offices.json';
import finances from '../../../data/records/financial-records.json';
import { useLanguage } from '../../hooks/useLanguage';
import { FinancialBreakdownChart } from './DataCharts';

const SalaryRecords = lazy(() => import('./SalaryRecords'));

const localDatasets = [
  { id: 'barangays', label: 'Barangays', count: 134 },
  { id: 'officials', label: 'Officials', count: officials.officials.length },
  { id: 'offices', label: 'Offices', count: offices.offices.length },
  {
    id: 'finances',
    label: 'Financial records',
    count: finances.records.length,
  },
  {
    id: 'salaries',
    label: 'Salaries and allowances',
  },
];
export function DatasetNavigation() {
  const { label } = useLanguage();
  const [params] = useSearchParams();
  const selected = params.get('dataset') || 'barangays';
  return (
    <nav aria-label="Local dataset" className="flex flex-wrap gap-3 mb-7">
      {localDatasets.map(d => (
        <Link
          key={d.id}
          to={'/data' + (d.id === 'barangays' ? '' : '?dataset=' + d.id)}
          aria-current={selected === d.id ? 'page' : undefined}
          className={`border rounded-md px-4 py-2 text-sm font-medium ${selected === d.id ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-300 text-primary-700 hover:bg-primary-50'}`}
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
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="max-w-lg mb-6">
      <label htmlFor="record-query" className="block font-medium text-sm mb-2">
        Search these records
      </label>
      <input
        id="record-query"
        type="search"
        value={value}
        maxLength={120}
        onChange={e => onChange(e.target.value)}
        className="border border-gray-300 w-full rounded-md px-3 py-3 text-sm"
        placeholder="Search a name, office, or record…"
      />
    </div>
  );
}

export default function LocalRecordTables({ dataset }: { dataset: string }) {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').slice(0, 120);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (value: string) =>
    words.every(w => value.toLowerCase().includes(w));
  function setQuery(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value);
    else next.delete('q');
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
        <h2 className="text-2xl font-bold mb-4">
          Provincial and municipal officials
        </h2>
        <p className="text-gray-700 mb-5">
          DILG directory for the 2025–2028 term, snapshot February 2026; House
          representative from DBM’s 2026 directory.
        </p>
        <FilterInput value={q} onChange={setQuery} />
        <p role="status" className="text-sm mb-4">
          {rows.length} of {officials.officials.length} officials
        </p>
        <div className="overflow-x-auto border border-gray-300 rounded-lg">
          <table className="w-full text-sm text-left">
            <caption className="sr-only">Government officials</caption>
            <thead className="bg-primary-50">
              <tr>
                {[
                  'Name',
                  'Office',
                  'Municipality / scope',
                  'Office email',
                  'Directory date',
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
                  className="border-t border-gray-200"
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
                    {o.municipality || 'Province of Siquijor'}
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
                  <td className={td + ' whitespace-nowrap'}>{o.sourceAsOf}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {historicalGroups.map(group => (
          <details
            key={group.id}
            className="mt-6 border border-gray-300 rounded-lg bg-gray-50 p-4"
          >
            <summary className="cursor-pointer font-semibold text-gray-900">
              {group.title} ({group.asOf})
            </summary>
            <p className="text-sm text-gray-700 mt-2 mb-3">{group.note}</p>
            <div className="overflow-x-auto bg-white border border-gray-200 rounded-md">
              <table className="w-full text-sm text-left">
                <thead className="bg-primary-50">
                  <tr>
                    <th className="p-3" scope="col">
                      Name
                    </th>
                    <th className="p-3" scope="col">
                      Role ({group.asOf})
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
                Read Ordinance No. 2016-15 & Capilay Spring Park advisory →
              </Link>
              <a
                href={group.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 underline"
              >
                Original Municipal Government of San Juan post ↗
              </a>
            </div>
          </details>
        ))}
        <div className="flex flex-wrap gap-5 mt-6 text-primary-600">
          <a href="/data/officials.json" download className="underline">
            Download officials JSON
          </a>
          <Link
            to="/government/departments/provincial-officials"
            className="underline"
          >
            Officials and source notes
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
        <h2 className="text-2xl font-bold mb-4">Office contact directory</h2>
        <FilterInput value={q} onChange={setQuery} />
        <p role="status" className="text-sm mb-4">
          {rows.length} of {offices.offices.length} offices
        </p>
        <div className="overflow-x-auto border border-gray-300 rounded-lg">
          <table className="w-full text-sm text-left">
            <caption className="sr-only">Siquijor office contacts</caption>
            <thead className="bg-primary-50">
              <tr>
                {['Office', 'Address', 'Telephone', 'Email / Online'].map(h => (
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
                  <tr key={o.id} className="border-t border-gray-200">
                    <th scope="row" className={td + ' font-medium min-w-48'}>
                      {o.office}
                      <Report record={o.office + ' · ' + o.id} />
                    </th>
                    <td className={td}>
                      {o.address || '—'}
                      {hours ? (
                        <div className="text-xs text-gray-600 mt-1">
                          Hours: {hours}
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
                                Facebook page ↗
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
        <div className="flex flex-wrap gap-5 mt-6 text-primary-600">
          <a href="/data/offices.json" download className="underline">
            Download office JSON
          </a>
          <Link
            to="/government/departments/office-directory"
            className="underline"
          >
            Office details and source dates
          </Link>
        </div>
      </>
    );
  }
  const statement = finances.records.find(
    r => r.recordType === 'statement-of-receipts-and-expenditures'
  );
  const metrics = (statement?.metrics || []).filter(m =>
    matches(m.label + ' ' + m.section)
  );
  const notices = finances.records.filter(
    r => r.recordType === 'procurement-notice'
  );
  return (
    <>
      <h2 className="text-2xl font-bold mb-4">Provincial finances</h2>
      <p className="mb-6">
        <Link
          className="text-primary-600 underline"
          to="/government/transparency/receipts-2025"
        >
          Explore 2025 cash and receipt categories →
        </Link>
      </p>
      <h3 className="text-xl font-semibold mb-4">
        Complete statement, FY 2024
      </h3>
      <p className="text-gray-700 mb-5">
        Reported receipts, expenditures and cash balances for the Provincial
        Government of Siquijor. Amounts are in{' '}
        <strong>million Philippine pesos</strong>, Financial year: 2024. Source:
        DBM BESF 2026, Table F.10.
      </p>
      <FinancialBreakdownChart />
      <FilterInput value={q} onChange={setQuery} />
      <p role="status" className="text-sm mb-4">
        {metrics.length} of 50 financial measures
      </p>
      <div className="overflow-x-auto border border-gray-300 rounded-lg">
        <table className="w-full text-sm text-left">
          <caption className="sr-only">
            FY 2024 provincial receipts and expenditures in million Philippine
            pesos
          </caption>
          <thead className="bg-primary-50">
            <tr>
              <th scope="col" className={td}>
                Measure
              </th>
              <th scope="col" className={td}>
                Section
              </th>
              <th scope="col" className={td + ' text-right'}>
                PHP million
              </th>
            </tr>
          </thead>
          <tbody>
            {metrics.map(m => (
              <tr key={m.key} className="border-t border-gray-200">
                <th scope="row" className={td + ' font-medium'}>
                  {m.label}
                </th>
                <td className={td}>{m.section}</td>
                <td className={td + ' text-right font-mono'}>
                  {m.sourceValue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="text-xl font-semibold my-6">
        Provincial procurement notices
      </h3>
      <p className="text-gray-700 text-sm mb-4">
        ABC is the approved budget ceiling for a notice, not a paid or awarded
        contract amount. All deadlines below have passed.
      </p>
      <div className="overflow-x-auto border border-gray-300 rounded-lg">
        <table className="w-full text-sm text-left">
          <caption className="sr-only">
            Published provincial procurement notices
          </caption>
          <thead className="bg-primary-50">
            <tr>
              {[
                'Reference',
                'Notice',
                'Published',
                'Closing date and Philippine time',
                'ABC (PHP)',
              ].map(h => (
                <th scope="col" key={h} className={td}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {notices.map(r => (
              <tr key={r.id} className="border-t border-gray-200">
                <th scope="row" className={td + ' font-medium'}>
                  {r.referenceNumber}
                </th>
                <td className={td}>{r.title}</td>
                <td className={td + ' whitespace-nowrap'}>{r.published}</td>
                <td className={td + ' whitespace-nowrap'}>
                  {r.closingDate}
                  {r.closingTime && <div>{formatTime(r.closingTime)}</div>}
                </td>
                <td className={td + ' text-right whitespace-nowrap'}>
                  {r.abcPesos?.toLocaleString('en-PH', {
                    minimumFractionDigits: 2,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-5 mt-6 text-primary-600">
        <a href="/data/financial-records.json" download className="underline">
          Download financial records JSON
        </a>
        <a
          href="/documents/siquijor-finance-sre-2024-dbm-besf2026-f10.pdf"
          className="underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          Download the financial statement (PDF)
        </a>
        <Link to="/government/transparency/procurement" className="underline">
          Full procurement details
        </Link>
      </div>
    </>
  );
}
