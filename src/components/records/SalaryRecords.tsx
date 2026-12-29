import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChevronDown, Download, Search } from 'lucide-react';
import salaries from '../../../data/records/salaries.json';
import { useLanguage } from '../../hooks/useLanguage';
import LocalGovernmentPay from './LocalGovernmentPay';

type Salary = (typeof salaries.records)[number];
const { records } = salaries;
const years = [...new Set(records.map(r => r.year))].sort((a, b) => a - b);
const agencies = [...new Set(records.map(r => r.agency))].sort();
const currency = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});
const centavos = (r: Salary) => Number(r.amountPhp.replace('.', ''));
const normalize = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const field =
  'mt-1.5 block w-full rounded-md border border-gray-400 bg-surface p-3 text-sm font-normal';
const columns =
  'md:grid md:grid-cols-[4rem_1.4fr_1fr_9rem_1.25rem] gap-4 items-center px-4 py-3';

function Breakdown({ record }: { record: Salary }) {
  const { copy } = useLanguage();
  const parts = [
    ['basicSalary', copy('Basic salary', 'Batakang sweldo')],
    ['peraAdcomHonorarium', 'PERA / ADCOM / Honorarium'],
    ['allowances', copy('Allowances', 'Mga allowance')],
    [
      'bonusIncentivesBenefits',
      copy(
        'Bonuses, incentives and benefits',
        'Mga bonus, insentibo ug benepisyo'
      ),
    ],
    ['others', copy('Other payments', 'Ubang bayad')],
    [
      'priorYearsAdjustment',
      copy('Prior years’ adjustment', 'Kausaban sa miaging mga tuig'),
    ],
    ['discretionaryEme', 'Discretionary / EME'],
    ['totalPhp', copy('Position total', 'Kinatibuk-an sa posisyon')],
  ] as const;
  return (
    <div className="bg-gray-50 border-t border-gray-200 p-4 space-y-4">
      <p className="text-xs text-gray-700">
        COA ROSA {record.year} · {copy('Agency record', 'Rekord sa ahensya')}{' '}
        (II), p. {record.sourcePage} ·{' '}
        {copy(
          'A dash means no value was reported.',
          'Ang gitling nagpasabot nga walay gireport nga kantidad.'
        )}
      </p>
      {record.breakdown.map(p => (
        <section key={p.position} className="grid md:grid-cols-[1fr_2fr] gap-3">
          <div>
            <h4 className="font-semibold">{p.position}</h4>
            {p.name !== record.name && <p>{p.name}</p>}
            {p.agency !== record.agency && <p>{p.agency}</p>}
            <p className="text-xs text-gray-700 mt-1">
              {copy('Position details', 'Detalye sa posisyon')} (VI), p.{' '}
              {p.sourcePage}
              {p.monthsServed !== null && (
                <>
                  {' '}
                  · {p.monthsServed}{' '}
                  {copy('months reported', 'ka bulan nga gireport')}
                </>
              )}
            </p>
          </div>
          <dl className="divide-y divide-gray-200">
            {parts.map(([key, label]) => (
              <div
                key={key}
                className={`flex justify-between gap-3 py-1.5 ${key === 'totalPhp' ? 'font-semibold' : ''}`}
              >
                <dt>{label}</dt>
                <dd className="tabular-nums">
                  {p[key] === null ? '—' : currency.format(Number(p[key]))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

function SalaryList({ rows }: { rows: Salary[] }) {
  const { copy } = useLanguage();
  const [limit, setLimit] = useState(25);
  if (!rows.length)
    return (
      <p className="py-10 text-center text-gray-700">
        {copy(
          'No records match. Try another name, year or agency.',
          'Walay mitugma. Sulayi ang laing ngalan, tuig o ahensya.'
        )}
      </p>
    );
  return (
    <>
      <div className="rounded-lg border border-gray-300 divide-y divide-gray-200 text-sm">
        <div
          aria-hidden="true"
          className={`hidden ${columns} bg-primary-50 rounded-t-lg font-semibold`}
        >
          <span>{copy('Year', 'Tuig')}</span>
          <span>{copy('Name and position', 'Ngalan ug posisyon')}</span>
          <span>{copy('Agency', 'Ahensya')}</span>
          <span className="text-right">
            {copy('Gross amount', 'Kinatibuk-ang bayad')}
          </span>
        </div>
        {rows.slice(0, limit).map(r => (
          <details key={[r.year, r.agency, r.name].join('|')} className="group">
            <summary
              className={`${columns} cursor-pointer list-none hover:bg-gray-50 group-open:bg-primary-50`}
            >
              <span className="block text-gray-700 mb-1 md:mb-0">{r.year}</span>
              <span className="block">
                <strong className="font-semibold">{r.name}</strong>
                <span className="block text-gray-700">{r.position}</span>
              </span>
              <span className="block text-gray-700">{r.agency}</span>
              <span className="inline-block mt-2 md:mt-0 font-semibold tabular-nums text-right">
                {currency.format(Number(r.amountPhp))}
              </span>
              <ChevronDown
                className="size-5 float-right mt-2 md:mt-0 text-primary-700 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <Breakdown record={r} />
          </details>
        ))}
      </div>
      {limit < rows.length && (
        <button
          type="button"
          className="block mx-auto mt-5 rounded-md border border-primary-600 px-5 py-2 text-primary-700 font-medium hover:bg-primary-50"
          onClick={() => setLimit(limit + 25)}
        >
          {copy('Show more records', 'Ipakita ang dugang rekord')} ({limit} /{' '}
          {rows.length})
        </button>
      )}
    </>
  );
}

export default function SalaryRecords() {
  const { copy, label } = useLanguage();
  const [params] = useSearchParams();
  // Keep existing links to individual records and their filters working.
  const reported =
    params.get('view') === 'reported' ||
    ['year', 'agency', 'q'].some(key => params.has(key));
  return (
    <section aria-labelledby="salaries-heading">
      <h2 className="text-2xl font-bold" id="salaries-heading">
        {label('Salaries and allowances')}
      </h2>
      <nav
        aria-label={label('Salaries and allowances')}
        className="flex flex-wrap gap-x-6 mt-2 mb-5 border-b border-gray-300"
      >
        {[
          {
            active: !reported,
            url: '/data?dataset=salaries',
            text: copy(
              'Province and municipalities',
              'Probinsya ug mga lungsod'
            ),
          },
          {
            active: reported,
            url: '/data?dataset=salaries&view=reported',
            text:
              copy('Individual COA records', 'Mga rekord sa COA matag tawo') +
              ` (${records.length})`,
          },
        ].map(item => (
          <Link
            key={item.url}
            to={item.url}
            aria-current={item.active ? 'page' : undefined}
            className={`border-b-2 py-2 text-sm font-semibold ${item.active ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-700 hover:text-primary-700'}`}
          >
            {item.text}
          </Link>
        ))}
      </nav>
      {reported ? <ReportedPay /> : <LocalGovernmentPay />}
    </section>
  );
}

function ReportedPay() {
  const { copy } = useLanguage();
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') || '').slice(0, 120);
  const agency = agencies.find(a => a === params.get('agency')) || '';
  const year = years.find(y => String(y) === params.get('year'));
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const matches = records.filter(r => {
    if (agency && r.agency !== agency) return false;
    const text = normalize(
      [
        r.name,
        r.position,
        r.agency,
        ...r.breakdown.flatMap(p => [p.name, p.position]),
      ].join(' ')
    );
    return words.every(w => text.includes(w));
  });
  const rows = year ? matches.filter(r => r.year === year) : matches;
  const totals = new Map<number, number>();
  for (const r of matches) {
    totals.set(r.year, (totals.get(r.year) ?? 0) + centavos(r));
  }
  const max = Math.max(...totals.values(), 1);
  const total = rows.reduce((sum, r) => sum + centavos(r), 0);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.set('view', 'reported');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h3 className="text-xl font-semibold">
          {copy(
            'Reported salaries and allowances',
            'Gireport nga mga sweldo ug allowance'
          )}
        </h3>
        <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-primary-700">
          <span className="inline-flex items-center gap-1.5">
            <Download className="size-4" aria-hidden="true" />
            {copy('All records', 'Tanang rekord')}
          </span>
          <a href="/data/salaries.csv" className="underline" download>
            CSV
          </a>
          <a href="/data/salaries.json" className="underline" download>
            {copy('JSON with details', 'JSON nga may detalye')}
          </a>
        </div>
      </div>
      <p className="text-gray-800">
        {copy(
          'Gross pay before tax for officials and board members at Siquijor State College and Metro Siquijor Water District. These records exclude provincial and municipal payrolls.',
          'Bayad sa wala pa kuhai og buhis alang sa mga opisyal ug miyembro sa board sa Siquijor State College ug Metro Siquijor Water District. Wala dinhi ang payroll sa probinsya ug mga lungsod.'
        )}
      </p>
      <p className="text-sm mt-2 text-gray-700">
        COA ROSA · {salaries.period} ·{' '}
        <a className="text-primary-700 underline" href={salaries.sourceUrl}>
          {copy('BetterGov.ph dataset 44', 'Datos 44 sa BetterGov.ph')}
        </a>{' '}
        ·{' '}
        <Link
          className="text-primary-700 underline"
          to="/government/transparency/salaries"
        >
          {copy('How to read these records', 'Giunsa pagbasa ang mga rekord')}
        </Link>
      </p>
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr_0.65fr] mt-6 mb-5 text-sm font-medium">
        <label>
          {copy('Name or position', 'Ngalan o posisyon')}
          <span className="relative block">
            <Search
              className="size-4 absolute top-3.5 left-3 text-gray-700"
              aria-hidden="true"
            />
            <input
              type="search"
              maxLength={120}
              value={query}
              onChange={e => update('q', e.target.value)}
              className={field + ' pl-9'}
              placeholder={copy(
                'e.g. General Manager',
                'pananglitan, General Manager'
              )}
            />
          </span>
        </label>
        <label>
          {copy('Agency', 'Ahensya')}
          <select
            className={field}
            value={agency}
            onChange={e => update('agency', e.target.value)}
          >
            <option value="">{copy('Both agencies', 'Duha ka ahensya')}</option>
            {agencies.map(a => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          {copy('Report year', 'Tuig sa taho')}
          <select
            className={field}
            value={year || ''}
            onChange={e => update('year', e.target.value)}
          >
            <option value="">{copy('All years', 'Tanang tuig')}</option>
            {[...years].reverse().map(y => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-5 items-center border border-gray-300 rounded-lg p-4 mb-5">
        <div role="status">
          <div className="text-sm text-gray-700">
            {copy('Reported gross pay', 'Gireport nga bayad')} ·{' '}
            {year || salaries.period}
          </div>
          <div className="font-semibold text-2xl tabular-nums text-primary-800">
            {rows.length ? currency.format(total / 100) : '—'}
          </div>
          <div className="text-sm text-gray-700">
            {copy(
              `${rows.length} of ${records.length} records`,
              `${rows.length} sa ${records.length} ka rekord`
            )}
          </div>
        </div>
        <div>
          <p className="text-xs text-gray-700 mb-2">
            {copy(
              'Annual totals by report year. Select a bar to filter.',
              'Kinatibuk-ang bayad kada tuig. Pilia ang bar sa tuig.'
            )}
          </p>
          <div className="flex">
            {years.map((y, i) => {
              const amount = totals.get(y);
              const title = `${y} · ${amount === undefined ? copy('No matching records', 'Walay mitugma') : currency.format(amount / 100)}`;
              return (
                <button
                  key={y}
                  type="button"
                  title={title}
                  aria-label={title}
                  aria-pressed={year === y}
                  className="group flex-1 min-w-0 rounded-sm hover:bg-primary-50 aria-pressed:bg-primary-50"
                  onClick={() => update('year', year === y ? '' : String(y))}
                >
                  <span className="h-16 flex items-end justify-center border-b border-gray-300">
                    {amount !== undefined && (
                      <span
                        className={`block w-2/3 min-h-px max-w-10 rounded-t-sm group-hover:bg-primary-700 ${year && year !== y ? 'bg-primary-200' : 'bg-primary-600'}`}
                        style={{ height: (amount / max) * 100 + '%' }}
                      />
                    )}
                  </span>
                  <span
                    className={`block relative left-1/2 -translate-x-1/2 w-max text-xs tabular-nums ${i % 4 ? 'invisible md:visible' : ''} ${year === y ? 'font-bold text-primary-700' : ''}`}
                  >
                    {y}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-between items-center gap-2 text-sm mb-3">
        <p className="text-gray-700">
          {copy(
            'Open a record for its pay breakdown and report pages.',
            'Ablihi ang rekord aron makita ang detalye sa bayad ug mga panid sa taho.'
          )}
        </p>
        <button
          type="button"
          className="underline text-primary-700"
          onClick={() =>
            setParams(
              { dataset: 'salaries', view: 'reported' },
              { replace: true }
            )
          }
        >
          {copy('Clear filters', 'Hawani ang filter')}
        </button>
      </div>
      <SalaryList key={params.toString()} rows={rows} />
    </>
  );
}
