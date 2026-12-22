import { useState } from 'react';
import { ArrowLeftRight, Calculator, Clock } from 'lucide-react';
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

function timeToMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function getManilaClock(nowMs: number) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(nowMs);
  const byType = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const today = `${byType.year}-${byType.month}-${byType.day}`;
  const hour = Number(byType.hour) % 24;
  const minute = Number(byType.minute);
  return { today, minutesNow: hour * 60 + minute };
}

function formatCountdown(diffMinutes: number, bisaya: boolean) {
  if (diffMinutes <= 0) return bisaya ? 'Karon na' : 'Now';
  const h = Math.floor(diffMinutes / 60);
  const m = diffMinutes % 60;
  if (h === 0) return bisaya ? `sulod sa ${m} min` : `in ${m}m`;
  if (m === 0) return bisaya ? `sulod sa ${h} oras` : `in ${h}h`;
  return bisaya ? `sulod sa ${h} oras ${m} min` : `in ${h}h ${m}m`;
}

function addOneDay(isoDate: string) {
  const dt = new Date(isoDate + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + 1);
  return dt.toISOString().slice(0, 10);
}

function FareEstimator({
  fares,
}: {
  fares: Record<string, number | undefined>;
}) {
  const { copy, label } = useLanguage();
  const entries = Object.entries(fares).filter(
    (pair): pair is [string, number] => typeof pair[1] === 'number'
  );
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    entries.forEach(([key], i) => {
      init[key] = i === 0 ? 1 : 0;
    });
    return init;
  });

  const totalPassengers = Object.values(counts).reduce((a, b) => a + b, 0);
  const totalPesos = entries.reduce(
    (sum, [key, price]) => sum + (counts[key] || 0) * price,
    0
  );

  function adjust(key: string, delta: number) {
    setCounts(prev => ({
      ...prev,
      [key]: Math.max(0, Math.min(30, (prev[key] || 0) + delta)),
    }));
  }

  return (
    <details className="mt-3 rounded-md border border-gray-200 bg-gray-50 p-3 text-sm">
      <summary className="cursor-pointer font-medium text-primary-700 inline-flex items-center gap-1.5">
        <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
        {copy('Estimate group ticket cost', 'Banabana sa kinatibuk-ang plete')}
      </summary>
      <div className="mt-3 space-y-2">
        {entries.map(([type, price]) => {
          const count = counts[type] || 0;
          return (
            <div
              key={type}
              className="flex items-center justify-between gap-2 text-xs sm:text-sm"
            >
              <span>
                {label(type)}{' '}
                <span className="text-gray-600 tabular-nums">(₱{price})</span>
              </span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjust(type, -1)}
                  aria-label={copy(
                    `Decrease ${type} passengers`,
                    `Minus pasahero (${label(type)})`
                  )}
                  className="w-7 h-7 rounded border border-gray-300 bg-white font-bold text-gray-700 hover:bg-gray-100"
                >
                  −
                </button>
                <span className="w-5 text-center font-semibold tabular-nums">
                  {count}
                </span>
                <button
                  type="button"
                  onClick={() => adjust(type, 1)}
                  aria-label={copy(
                    `Increase ${type} passengers`,
                    `Dugang pasahero (${label(type)})`
                  )}
                  className="w-7 h-7 rounded border border-gray-300 bg-white font-bold text-gray-700 hover:bg-gray-100"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
        <div className="pt-2 mt-2 border-t border-gray-200 flex items-baseline justify-between font-semibold tabular-nums">
          <span>
            {copy(
              `Estimated fare (${totalPassengers} passenger${totalPassengers === 1 ? '' : 's'})`,
              `Banabana nga plete (${totalPassengers} pasahero)`
            )}
          </span>
          <span className="text-primary-800">
            ₱{totalPesos.toLocaleString('en-PH')}
          </span>
        </div>
        <p className="text-xs text-gray-600">
          {copy(
            'Excludes port terminal fees and onward tricycle/multicab fares. Confirm current rates at the ticket booth.',
            'Wala pay labot ang terminal fee ug plete sa traysikol/multicab. Kumpirmaha ang plete sa ticket booth.'
          )}
        </p>
      </div>
    </details>
  );
}

export default function Ferries() {
  const { copy, label, bisaya } = useLanguage();
  const { get, set, setMany, reset } = useFilters();
  const from = get('from');
  const to = get('to');
  const nowMs = useClock();
  const { today, minutesNow } = getManilaClock(nowMs);
  const date =
    /^\d{4}-\d\d-\d\d$/.test(get('date')) &&
    Number.isFinite(Date.parse(get('date'))) &&
    new Date(get('date')).toISOString().slice(0, 10) === get('date')
      ? get('date')
      : today;
  const isToday = date === today;
  const day = new Date(date + 'T00:00:00Z').getUTCDay();

  const rows = ferries
    .filter(
      f =>
        (!from || f.from === from) &&
        (!to || f.to === to) &&
        (!f.days.length || f.days.some(d => d === day)) &&
        (!f.dates.length || f.dates.some(d => d === date))
    )
    .sort((a, b) => {
      if (isToday) {
        const aNext = a.times.find(t => timeToMinutes(t) > minutesNow);
        const bNext = b.times.find(t => timeToMinutes(t) > minutesNow);
        if (aNext && !bNext) return -1;
        if (!aNext && bNext) return 1;
        if (aNext && bNext) return aNext.localeCompare(bNext);
      }
      return a.times[0].localeCompare(b.times[0]);
    });

  // Compute earliest upcoming departure across filtered routes when viewing today
  const upcomingGlobal = isToday
    ? rows
        .flatMap(f =>
          f.times
            .filter(t => timeToMinutes(t) > minutesNow)
            .map(time => ({
              time,
              diff: timeToMinutes(time) - minutesNow,
              from: f.from,
              to: f.to,
              operator: f.operator,
            }))
        )
        .sort((a, b) => a.diff - b.diff)[0] || null
    : null;

  const canSwap =
    Boolean(from || to) &&
    (!to || origins.includes(to)) &&
    (!from || destinations.includes(from));

  function handleSwap() {
    if (!canSwap) return;
    setMany({ from: to, to: from });
  }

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
        <div className="flex items-end">
          <button
            type="button"
            onClick={handleSwap}
            disabled={!canSwap}
            title={copy(
              'Swap origin and destination',
              'Ibaylo ang gikan ug padulong'
            )}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-3 text-xs font-medium text-primary-700 hover:bg-primary-50 disabled:opacity-40 disabled:cursor-not-allowed w-full sm:w-auto"
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            <span>{copy('Swap', 'Ibaylo')}</span>
          </button>
        </div>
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

      {/* Next-departure live summary bar for today */}
      {isToday && rows.length > 0 && (
        <div
          role="status"
          className={`mb-5 rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3 ${
            upcomingGlobal
              ? 'border-success-300 bg-success-50 text-success-900'
              : 'border-warning-300 bg-warning-50 text-warning-900'
          }`}
        >
          <div className="flex items-start gap-2.5 text-sm">
            <Clock className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            {upcomingGlobal ? (
              <div>
                <p className="font-semibold">
                  {copy(
                    'Next listed sailing today:',
                    'Sunod nga biyahe karon:'
                  )}{' '}
                  <span className="tabular-nums">
                    {formatTime(upcomingGlobal.time)}
                  </span>{' '}
                  ({formatCountdown(upcomingGlobal.diff, bisaya)})
                </p>
                <p className="text-xs mt-0.5">
                  {upcomingGlobal.from} → {upcomingGlobal.to} ·{' '}
                  {upcomingGlobal.operator}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-semibold">
                  {copy(
                    'All listed departures for today have already passed.',
                    'Nahuman na ang tanang nalista nga biyahe karong adlawa.'
                  )}
                </p>
                <p className="text-xs mt-0.5">
                  {copy(
                    'Check tomorrow’s timetable or confirm extra sailings directly with the operator.',
                    'Tan-awa ang iskedyul ugma o pangutana sa kompanya kon adunay dugang biyahe.'
                  )}
                </p>
              </div>
            )}
          </div>
          {!upcomingGlobal && (
            <button
              type="button"
              onClick={() => set('date', addOneDay(today))}
              className="rounded-md bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              {copy('View tomorrow’s sailings', 'Tan-awa ang biyahe ugma')} →
            </button>
          )}
        </div>
      )}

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
        <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-sm">
          <Link className={linkStyle} to="/gateways">
            {copy('View ports on the map', 'Mga pantalan sa mapa')} →
          </Link>
          <Link className={linkStyle} to="/services/tourism/local-fares">
            {copy(
              'Onward tricycle & multicab fares',
              'Plete sa traysikol ug multicab'
            )}{' '}
            →
          </Link>
          <Link
            className={linkStyle}
            to="/services/tourism/airport-and-regional-transit"
          >
            {copy(
              'Siquijor Airport (IQR) & regional transit',
              'Tugpahanan (IQR) ug biyahe sa rehiyon'
            )}{' '}
            →
          </Link>
        </div>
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
          const nextTime = isToday
            ? f.times.find(t => timeToMinutes(t) > minutesNow) || null
            : null;
          return (
            <article
              key={[route, f.operator, frequency].join('/')}
              className="p-5 border border-gray-200 border-t-4 border-t-primary-500 rounded-lg"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <span className="text-primary-800 font-semibold">
                  {'mode' in f && f.mode === 'bus-roro'
                    ? copy(
                        'Ceres Bus + RoRo · Recurring schedule',
                        'Ceres Bus + RoRo · Regular nga iskedyul'
                      )
                    : dated
                      ? copy('Operator listing', 'Iskedyul sa kompanya')
                      : copy(
                          'PPA · Recurring reference',
                          'PPA · Regular nga iskedyul'
                        )}{' '}
                  · {frequency}
                </span>
                {nextTime && (
                  <span className="rounded-full bg-success-100 text-success-800 font-semibold px-2.5 py-0.5 tabular-nums">
                    {copy('Next:', 'Sunod:')} {formatTime(nextTime)} (
                    {formatCountdown(
                      timeToMinutes(nextTime) - minutesNow,
                      bisaya
                    )}
                    )
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold">{route}</h2>
              <p className="mt-1">
                {f.operator} {f.phone && <Phone phone={f.phone} />}
              </p>
              <ul className="flex flex-wrap gap-2 mt-4">
                {f.times.map(time => {
                  const passed = isToday && timeToMinutes(time) <= minutesNow;
                  const isNext = nextTime === time;
                  return (
                    <li
                      className={`font-semibold px-3 py-1 rounded-md tabular-nums ${
                        isNext
                          ? 'bg-success-600 text-white ring-2 ring-success-200'
                          : passed
                            ? 'bg-gray-100 text-gray-500 line-through'
                            : 'bg-primary-50 text-primary-900'
                      }`}
                      key={time}
                    >
                      <time dateTime={time}>{formatTime(time)}</time>
                      {passed && (
                        <span className="sr-only">
                          {' '}
                          ({copy('departed', 'nakalarga na')})
                        </span>
                      )}
                    </li>
                  );
                })}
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
                  <FareEstimator fares={f.fares} />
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
