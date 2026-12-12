import { useClock } from '../../hooks/useClock';
import { formatTime } from '../../lib/formatTime';
import { useFilters } from '../../hooks/useFilters';
import { Link } from 'react-router';
import { ferries } from '../../../data/records/community.json';
import { useLanguage } from '../../hooks/useLanguage';
import {
  Select,
  FilterBar,
  Evidence,
  Phone,
  linkStyle,
  inputStyle,
  Results,
} from './Controls';

const origins = [...new Set(ferries.map(f => f.from))];
const destinations = [...new Set(ferries.map(f => f.to))];
const weekday = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export default function Ferries() {
  const { copy, label } = useLanguage();
  const { get, set, reset } = useFilters();
  const from = get('from'),
    to = get('to');
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Manila',
  }).format(useClock());
  const date =
    /^\d{4}-\d\d-\d\d$/.test(get('date')) &&
    Number.isFinite(Date.parse(get('date'))) &&
    new Date(get('date')).toISOString().slice(0, 10) === get('date')
      ? get('date')
      : today;
  const day = new Date(date + 'T00:00:00Z').getUTCDay();
  const rows = ferries
    .filter(
      f =>
        (!from || f.from === from) &&
        (!to || f.to === to) &&
        (!f.days.length || f.days.some(d => d === day)) &&
        (!f.dates.length || f.dates.some(d => d === date))
    )
    .sort((a, b) => a.times[0].localeCompare(b.times[0]));
  return (
    <>
      <FilterBar reset={reset}>
        <Select
          label={copy('Leaving from', 'Gikan sa')}
          value={from}
          options={origins}
          all={copy('All ports', 'Tanang pantalan')}
          onChange={v => set('from', v, ['to'])}
        />
        <Select
          label={copy('Going to', 'Padulong sa')}
          value={to}
          options={destinations.filter(
            dest => !from || ferries.some(f => f.from === from && f.to === dest)
          )}
          all={copy('All destinations', 'Tanang adtoan')}
          onChange={v => set('to', v)}
        />
        <label className="text-sm font-medium min-w-0">
          {copy(
            'Travel date (Philippine time)',
            'Petsa sa biyahe (oras sa Pilipinas)'
          )}
          <input
            className={inputStyle}
            type="date"
            value={date}
            onChange={e => set('date', e.target.value)}
          />
        </label>
      </FilterBar>
      <div className="max-w-4xl space-y-2 text-gray-700">
        <p>
          {copy(
            'Use recurring PPA timetables as a guide. Dated operator trips appear only on listed days. Confirm departures, cancellations and fares with the operator before leaving.',
            'Giya lang ang regular nga iskedyul sa PPA. Makita lang ang biyahe nga naay petsa sa adlaw nga gilista sa kompanya. Kumpirmaha ang oras, kanselasyon ug plete sa dili pa molakaw.'
          )}
        </p>
        <p>
          {copy(
            'All departures use Philippine time. Matching listings from different sources can refer to the same sailing.',
            'Oras sa Pilipinas ang gigamit sa paggikan. Posibleng usa ra ka biyahe ang gilista sa lainlaing tinubdan.'
          )}
        </p>
        <Link className={linkStyle} to="/gateways">
          {copy('View ports on the map', 'Mga pantalan sa mapa')} →
        </Link>
      </div>
      <Results count={rows.length} />
      <div className="grid md:grid-cols-2 gap-4">
        {rows.map(f => {
          const dated = f.dates.length > 0;
          const route = f.from + ' → ' + f.to;
          const frequency = dated
            ? date
            : f.days.length
              ? f.days.map(day => label(weekday[day])).join(', ')
              : copy('Daily', 'Matag adlaw');
          return (
            <article
              key={[route, f.operator, frequency].join('/')}
              className="p-5 border border-gray-200 border-t-4 border-t-primary-500 rounded-lg"
            >
              <div className="text-xs text-primary-800 font-semibold mb-2">
                {dated
                  ? copy('Operator listing', 'Iskedyul sa kompanya')
                  : copy(
                      'PPA · Recurring reference',
                      'PPA · Regular nga iskedyul'
                    )}{' '}
                · {frequency}
              </div>
              <h2 className="text-xl font-bold">{route}</h2>
              <p className="mt-1">
                {f.operator} {f.phone && <Phone phone={f.phone} />}
              </p>
              <ul className="flex flex-wrap gap-2 mt-4">
                {f.times.map(time => (
                  <li
                    className="bg-primary-50 text-primary-900 font-semibold px-3 py-1 rounded-md tabular-nums"
                    key={time}
                  >
                    <time dateTime={time}>{formatTime(time)}</time>
                  </li>
                ))}
              </ul>
              {f.operatorTimes && (
                <p className="text-sm mt-3">
                  {copy(
                    'The operator lists different departures',
                    'Lahi ang iskedyul sa kompanya'
                  )}{' '}
                  · {f.operatorTimes.map(formatTime).join(', ')}.{' '}
                  {copy('Call to confirm.', 'Tawag aron makumpirma.')}
                </p>
              )}
              {f.fares && (
                <div className="mt-3 text-sm">
                  <h3 className="font-semibold">
                    {copy(
                      'Operator fares · confirm before travel',
                      'Plete sa kompanya · kumpirmaha sa dili pa mobiyahe'
                    )}
                  </h3>
                  <dl className="mt-2 grid grid-cols-2 gap-2">
                    {Object.entries(f.fares).map(([type, price]) => (
                      <div key={type} className="flex flex-wrap gap-x-2">
                        <dt>{label(type)}</dt>
                        <dd className="font-medium">₱{price}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              <Evidence
                ids={f.sourceIds}
                record={[f.operator, route, frequency].join(' · ')}
              />
            </article>
          );
        })}
      </div>
    </>
  );
}
