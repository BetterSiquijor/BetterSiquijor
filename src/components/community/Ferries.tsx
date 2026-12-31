import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Calculator,
  Calendar,
  Clock,
  Truck,
} from 'lucide-react';
import { useClock } from '../../hooks/useClock';
import { formatTime } from '../../lib/formatTime';
import { formatIsoDate } from '../../lib/updates';
import { useFilters } from '../../hooks/useFilters';
import { Link } from 'react-router';
import {
  ferries,
  rollingCargo,
  ferryAdvisories,
} from '../../../data/records/community.json';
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
const specialPortDates = [
  ...new Set(
    ferries
      .filter(f => 'mode' in f && f.mode === 'port-board-special')
      .flatMap(f => f.dates)
  ),
].sort();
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

type FerryAdvisory = (typeof ferryAdvisories)[number];

function getAdvisoryTimes(adv: FerryAdvisory): string[] {
  if ('times' in adv && Array.isArray(adv.times) && adv.times.length) {
    return adv.times;
  }
  if ('time' in adv && typeof adv.time === 'string' && adv.time) {
    return [adv.time];
  }
  return [];
}

function formatAdvisoryTimes(adv: FerryAdvisory): string {
  const times = getAdvisoryTimes(adv);
  return times.length ? times.map(formatTime).join(', ') : '';
}

function formatAdvisoryPorts(ports: string[]): string {
  return ports.map(p => `Port of ${p}`).join(' / ');
}

function advisoryMatchesFilter(
  adv: FerryAdvisory,
  from: string,
  to: string,
  rows: Array<{ operator: string }>
): boolean {
  if (!from && !to) return true;
  if (rows.some(r => adv.affectedOperators.includes(r.operator))) return true;
  const counterparts =
    'counterpartPorts' in adv && Array.isArray(adv.counterpartPorts)
      ? adv.counterpartPorts
      : [];
  if (from && to) {
    if (counterparts.length) {
      return (
        (adv.ports.includes(from) && counterparts.includes(to)) ||
        (counterparts.includes(from) && adv.ports.includes(to))
      );
    }
    return adv.ports.includes(from) || adv.ports.includes(to);
  }
  const activePort = from || to;
  return adv.ports.includes(activePort) || counterparts.includes(activePort);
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
                  className="w-7 h-7 rounded border border-gray-300 bg-surface font-bold text-gray-700 hover:bg-gray-100"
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
                  className="w-7 h-7 rounded border border-gray-300 bg-surface font-bold text-gray-700 hover:bg-gray-100"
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
  const hasSpecialPortBoard = specialPortDates.includes(date);
  const upcomingSpecialDate =
    specialPortDates.find(d => d >= today && d !== date) || null;

  const rows = ferries
    .filter(
      f =>
        (!from || f.from === from) &&
        (!to || f.to === to) &&
        (!hasSpecialPortBoard || !('mode' in f && f.mode === 'port-board')) &&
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

  const activeAdvisories = (ferryAdvisories || []).filter(
    adv =>
      adv.dates.includes(date) && advisoryMatchesFilter(adv, from, to, rows)
  );
  const upcomingAdvisories = (ferryAdvisories || [])
    .map(adv => ({
      adv,
      nextDate: adv.dates.find(d => d >= today && d !== date) || null,
    }))
    .filter(
      (
        entry
      ): entry is {
        adv: FerryAdvisory;
        nextDate: string;
      } =>
        Boolean(entry.nextDate) &&
        advisoryMatchesFilter(entry.adv, from, to, rows)
    );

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
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3 py-3 text-xs font-medium text-primary-700 hover:bg-primary-50 disabled:opacity-40 disabled:cursor-not-allowed w-full sm:w-auto"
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

      {/* Active Coast Guard / operator sea travel cancellation advisories */}
      {activeAdvisories.map(adv => {
        const timeText = formatAdvisoryTimes(adv);
        const multipleTimes = getAdvisoryTimes(adv).length > 1;
        return (
          <div
            key={adv.id}
            role="alert"
            className="mb-5 rounded-lg border border-error-300 bg-error-50 p-4 text-error-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 text-sm max-w-4xl">
                <AlertTriangle
                  className="w-5 h-5 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <p className="font-bold">
                    {copy(
                      `${multipleTimes ? 'Trips' : 'Trip'} temporarily cancelled (${formatIsoDate(date, false)}${timeText ? ` · ${timeText}` : ''}): ${adv.vessel} — ${adv.route}`,
                      `Temporaryong gikanselar ang ${multipleTimes ? 'mga biyahe' : 'biyahe'} (${formatIsoDate(date, true)}${timeText ? ` · ${timeText}` : ''}): ${adv.vessel} — ${adv.route}`
                    )}
                  </p>
                  <p className="text-xs leading-relaxed">
                    {bisaya ? adv.ceb : adv.en}
                  </p>
                  <p className="text-xs flex flex-wrap gap-x-3 gap-y-1">
                    <span>
                      {copy('Operator:', 'Kompanya:')} {adv.operator} (
                      <Phone phone={adv.operatorPhone} />)
                    </span>
                    <span>
                      {adv.issuer} (<Phone phone={adv.issuerPhone} />)
                    </span>
                  </p>
                </div>
              </div>
            </div>
            <Evidence
              ids={adv.sourceIds}
              record={`${adv.issuer} · ${adv.advisoryNumber} · ${adv.vessel} (${date})`}
            />
          </div>
        );
      })}

      {/* Active special holiday schedule banner */}
      {hasSpecialPortBoard && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-warning-300 bg-warning-50 p-4 flex flex-wrap items-center justify-between gap-3 text-warning-900"
        >
          <div className="flex items-start gap-2.5 text-sm max-w-3xl">
            <Calendar className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {copy(
                  `Special Port of Siquijor schedule active for ${formatIsoDate(date, false)}`,
                  `Espesyal nga iskedyul sa Port of Siquijor alang sa ${formatIsoDate(date, true)}`
                )}
              </p>
              <p className="text-xs mt-1 leading-relaxed">
                {date === '2027-01-01'
                  ? copy(
                      'Showing the reduced New Year’s Day schedule posted 31 December 2026 (16 sailings: 7 Siquijor → Dumaguete, 7 Dumaguete → Siquijor, and 2 OceanJet Siquijor → Tagbilaran–Cebu). Regular daily Port of Siquijor trips not on this notice—including Aleson Shipping Lines (whose MV CIARA JOIE 2 and SEAJET trips are also temporarily cancelled under Coast Guard SEA TRAVEL ADVISORY Nr. 02)—are hidden for this date. Schedules can change without prior notice; see also Coast Guard SEA TRAVEL ADVISORY Nr. 01 for Port of Larena (Maayo Shipping M/V MARTIN 8) and confirm other Port of Larena, Port of Lazi, and Ceres Liner trips directly with operators.',
                      'Gipakita ang gipamubo nga iskedyul sa Bag-ong Tuig nga gipost niadtong 31 Disyembre 2026 (16 ka biyahe: 7 Siquijor → Dumaguete, 7 Dumaguete → Siquijor, ug 2 ka OceanJet Siquijor → Tagbilaran–Cebu). Gitago una ang regular nga biyahe nga wala malista—lakip ang Aleson Shipping Lines (kansang MV CIARA JOIE 2 ug SEAJET temporaryong gikanselar usab ubos sa Coast Guard SEA TRAVEL ADVISORY Nr. 02). Mahimong mausab ang iskedyul nga walay daang pahibalo; tan-awa usab ang Coast Guard SEA TRAVEL ADVISORY Nr. 01 alang sa Port of Larena (Maayo Shipping M/V MARTIN 8) ug kumpirmaha direkta sa kompanya ang ubang biyahe sa Larena, Lazi, ug Ceres Liner.'
                    )
                  : copy(
                      'Showing the dated Port of Siquijor special schedule only. Regular daily Port of Siquijor trips not on this notice are hidden for this date; confirm all sailings with operators before travel.',
                      'Gipakita lamang ang espesyal nga iskedyul sa Port of Siquijor alang niining petsaha. Gitago una ang regular nga biyahe; kumpirmaha ang tanang biyahe sa kompanya sa dili pa mobiyahe.'
                    )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => set('date', addOneDay(date))}
            className="rounded-md border border-warning-400 bg-surface px-3 py-2 text-xs font-semibold text-warning-900 hover:bg-warning-100 cursor-pointer"
          >
            {copy(
              `View regular schedule (${formatIsoDate(addOneDay(date), false)})`,
              `Tan-awa ang regular nga iskedyul (${formatIsoDate(addOneDay(date), true)})`
            )}{' '}
            →
          </button>
        </div>
      )}

      {/* Heads-up notice when an upcoming sea travel cancellation advisory exists */}
      {upcomingAdvisories.map(({ adv, nextDate }) => {
        const timeText = formatAdvisoryTimes(adv);
        const portLabel = formatAdvisoryPorts(adv.ports);
        return (
          <div
            key={`upcoming-${adv.id}`}
            role="status"
            className="mb-5 rounded-lg border border-error-300 bg-error-50 p-4 flex flex-wrap items-center justify-between gap-3 text-error-900"
          >
            <div className="flex items-start gap-2.5 text-sm max-w-3xl">
              <AlertTriangle
                className="w-5 h-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  {copy(
                    `Upcoming sea travel cancellation: ${formatIsoDate(nextDate, false)} (${adv.vessel}, ${portLabel})`,
                    `Umaabot nga kanselasyon sa biyahe: ${formatIsoDate(nextDate, true)} (${adv.vessel}, ${portLabel})`
                  )}
                </p>
                <p className="text-xs mt-1 leading-relaxed">
                  {copy(
                    `${adv.issuer} ${adv.advisoryNumber} temporarily cancels ${adv.operator}’s ${adv.vessel} (${adv.route}, ${formatIsoDate(nextDate, false)}${timeText ? ` · ${timeText}` : ''}) for New Year’s Day. Switch travel date to inspect full advisory details.`,
                    `Temporaryong gikanselar sa ${adv.issuer} (${adv.advisoryNumber}) ang ${adv.vessel} sa ${adv.operator} (${adv.route}, ${formatIsoDate(nextDate, true)}${timeText ? ` · ${timeText}` : ''}) alang sa Bag-ong Tuig. Ilisi ang petsa aron makita ang kompletong pahibalo.`
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => set('date', nextDate)}
              className="rounded-md bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700 cursor-pointer"
            >
              {copy(
                `View ${formatIsoDate(nextDate, false)} advisory`,
                `Tan-awa ang pahibalo (${formatIsoDate(nextDate, true)})`
              )}{' '}
              →
            </button>
          </div>
        );
      })}

      {/* Heads-up notice when an upcoming Port of Siquijor special schedule exists */}
      {!hasSpecialPortBoard && upcomingSpecialDate && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-warning-300 bg-warning-50 p-4 flex flex-wrap items-center justify-between gap-3 text-warning-900"
        >
          <div className="flex items-start gap-2.5 text-sm max-w-3xl">
            <Calendar className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {copy(
                  `Upcoming holiday schedule: ${formatIsoDate(upcomingSpecialDate, false)} (Port of Siquijor)`,
                  `Umaabot nga holiday nga iskedyul: ${formatIsoDate(upcomingSpecialDate, true)} (Port of Siquijor)`
                )}
              </p>
              <p className="text-xs mt-1 leading-relaxed">
                {upcomingSpecialDate === '2027-01-01'
                  ? copy(
                      'Port of Siquijor posted a reduced New Year’s Day timetable (16 trips total; Aleson Shipping MV CIARA JOIE 2 and SEAJET trips are temporarily cancelled per Coast Guard SEA TRAVEL ADVISORY Nr. 02). Switch travel date to inspect exact Jan 1 departures.',
                      'Gipagawas sa Port of Siquijor ang gipamubo nga iskedyul sa Bag-ong Tuig (16 ka biyahe tanan; temporaryong gikanselar ang MV CIARA JOIE 2 ug SEAJET sa Aleson Shipping subay sa Coast Guard SEA TRAVEL ADVISORY Nr. 02). Ilisi ang petsa aron makita ang eksaktong biyahe sa Ene 1.'
                    )
                  : copy(
                      'A dated special schedule is posted for Port of Siquijor on this upcoming date. Switch travel date to inspect exact departures.',
                      'Adunay espesyal nga iskedyul alang sa Port of Siquijor niining umaabot nga petsa. Ilisi ang petsa aron makita ang eksaktong biyahe.'
                    )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => set('date', upcomingSpecialDate)}
            className="rounded-md bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700 cursor-pointer"
          >
            {copy(
              `View ${formatIsoDate(upcomingSpecialDate, false)} schedule`,
              `Tan-awa ang iskedyul (${formatIsoDate(upcomingSpecialDate, true)})`
            )}{' '}
            →
          </button>
        </div>
      )}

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

      <div className="max-w-4xl space-y-2 text-sm leading-relaxed text-gray-700">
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
        <details className="py-1">
          <summary className="font-bold text-primary-700">
            {copy(
              'Fares, ports, and onward travel',
              'Plete, mga pantalan ug sunod nga biyahe'
            )}
          </summary>
          <div className="flex flex-wrap gap-x-5 gap-y-2 py-3 text-sm">
            <a className={linkStyle} href="#lite-ferry-ten-rates">
              {copy(
                'M/V Lite Ferry Ten rolling cargo & promo fares (Larena)',
                'Taripa sa rolling cargo ug promo plete sa M/V Lite Ferry Ten (Larena)'
              )}{' '}
              ↓
            </a>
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
        </details>
      </div>

      <Results count={rows.length} />

      <div className="grid md:grid-cols-2 gap-4">
        {rows.map(f => {
          const dated = f.dates.length > 0;
          const route = f.from + ' → ' + f.to;
          const via = 'via' in f ? f.via : undefined;
          const vessel = 'vessel' in f ? f.vessel : undefined;
          const altPhone = 'altPhone' in f ? f.altPhone : undefined;
          const eta = 'eta' in f ? f.eta : undefined;
          const etaNextDay = 'etaNextDay' in f && Boolean(f.etaNextDay);
          const fareNote = 'fareNote' in f ? f.fareNote : undefined;
          const sailings =
            'sailings' in f && Array.isArray(f.sailings)
              ? (f.sailings as Array<{
                  time: string;
                  eta: string;
                  vessel?: string;
                }>)
              : undefined;
          const sailingByTime = sailings
            ? new Map(sailings.map(s => [s.time, s]))
            : null;
          const hasVaryingVessels = sailings
            ? new Set(sailings.map(s => s.vessel).filter(Boolean)).size > 1
            : false;
          const ppaTimes =
            'ppaTimes' in f && Array.isArray(f.ppaTimes)
              ? (f.ppaTimes as string[])
              : undefined;
          const isSpecialBoard = 'mode' in f && f.mode === 'port-board-special';
          const frequency = dated
            ? formatIsoDate(date, bisaya)
            : f.days.length
              ? f.days.map(day => label(weekday[day])).join(', ')
              : copy('Daily', 'Matag adlaw');
          const nextTime = isToday
            ? f.times.find(t => timeToMinutes(t) > minutesNow) || null
            : null;
          return (
            <article
              key={[route, via || '', f.operator, frequency].join('/')}
              className="p-5 border border-gray-200 bg-surface rounded-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <span
                  className={`font-semibold ${
                    isSpecialBoard ? 'text-warning-900' : 'text-primary-800'
                  }`}
                >
                  {'mode' in f && f.mode === 'bus-roro'
                    ? copy(
                        'Ceres Bus + RoRo · Recurring schedule',
                        'Ceres Bus + RoRo · Regular nga iskedyul'
                      )
                    : isSpecialBoard
                      ? copy(
                          'Port of Siquijor special schedule',
                          'Espesyal nga iskedyul sa Port of Siquijor'
                        )
                      : 'mode' in f && f.mode === 'port-board'
                        ? copy(
                            'Port of Siquijor board (20 Dec 2026)',
                            'Iskedyul sa Port of Siquijor (20 Dis 2026)'
                          )
                        : 'mode' in f && f.mode === 'operator-counter'
                          ? copy(
                              'Operator counter · Recurring schedule',
                              'Ticketing counter · Regular nga iskedyul'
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
              <h2 className="text-xl font-bold">
                {route}
                {via && (
                  <span className="ml-2 text-sm font-medium text-gray-600">
                    ({copy('via', 'agi sa')} {via})
                  </span>
                )}
              </h2>
              <p className="mt-1 text-sm text-gray-800 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium">
                  {f.operator}
                  {vessel ? ` · ${vessel}` : ''}
                </span>
                {f.phone && (
                  <span>
                    {altPhone && (
                      <span className="text-xs text-gray-600">
                        {copy('Larena:', 'Larena:')}{' '}
                      </span>
                    )}
                    <Phone phone={f.phone} />
                  </span>
                )}
                {altPhone && (
                  <span>
                    <span className="text-xs text-gray-600">
                      · {copy('PPA listing:', 'Lista sa PPA:')}{' '}
                    </span>
                    <Phone phone={altPhone} />
                  </span>
                )}
              </p>
              <ul className="flex flex-wrap items-center gap-2 mt-4">
                {f.times.map(time => {
                  const passed = isToday && timeToMinutes(time) <= minutesNow;
                  const isNext = nextTime === time;
                  const sailing = sailingByTime?.get(time);
                  return (
                    <li
                      className={`px-3 py-1.5 rounded-md tabular-nums ${
                        isNext
                          ? 'bg-success-600 text-white ring-2 ring-success-200'
                          : passed
                            ? 'bg-gray-100 text-gray-500'
                            : 'bg-primary-50 text-primary-900'
                      }`}
                      key={time}
                    >
                      <div className="flex items-baseline gap-1.5">
                        <time
                          dateTime={time}
                          className={`font-semibold ${passed ? 'line-through' : ''}`}
                        >
                          {formatTime(time)}
                        </time>
                        {sailing && (
                          <span
                            className={`text-xs font-normal ${
                              isNext
                                ? 'text-success-50'
                                : passed
                                  ? 'text-gray-400'
                                  : 'text-primary-800/80'
                            }`}
                          >
                            → {formatTime(sailing.eta)}
                          </span>
                        )}
                      </div>
                      {sailing && hasVaryingVessels && sailing.vessel && (
                        <div
                          className={`text-[11px] leading-tight mt-0.5 ${
                            isNext
                              ? 'text-success-50'
                              : passed
                                ? 'text-gray-400'
                                : 'text-gray-600'
                          }`}
                        >
                          {sailing.vessel}
                        </div>
                      )}
                      {passed && (
                        <span className="sr-only">
                          {' '}
                          ({copy('departed', 'nakalarga na')})
                        </span>
                      )}
                    </li>
                  );
                })}
                {eta && (
                  <li className="text-xs font-medium px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 tabular-nums">
                    ETA {formatTime(eta)}
                    {etaNextDay ? copy(' (next day)', ' (sunod adlaw)') : ''}
                  </li>
                )}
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
              {ppaTimes && (
                <p className="text-xs text-gray-600 mt-2">
                  {copy(
                    'Older undated PPA webpage lists',
                    'Lahi ang walay petsa nga lista sa PPA'
                  )}{' '}
                  · {ppaTimes.map(formatTime).join(', ')}.{' '}
                  {copy(
                    'Confirm before travel.',
                    'Kumpirmaha sa dili pa mobiyahe.'
                  )}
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
                  {fareNote && (
                    <p className="text-xs text-gray-600 mt-0.5">{fareNote}</p>
                  )}
                  <dl className="mt-2 grid grid-cols-2 gap-2">
                    {Object.entries(f.fares).map(([type, price]) => (
                      <div key={type} className="flex flex-wrap gap-x-2">
                        <dt>{label(type)}</dt>
                        <dd className="font-medium">
                          ₱{price.toLocaleString('en-PH')}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <FareEstimator fares={f.fares} />
                </div>
              )}
              {!dated &&
                activeAdvisories
                  .filter(adv => adv.affectedOperators.includes(f.operator))
                  .map(adv => {
                    const isDirectOperator =
                      adv.affectedOperators[0] === f.operator;
                    const timeText = formatAdvisoryTimes(adv);
                    const portLabel = formatAdvisoryPorts(adv.ports);
                    return (
                      <div
                        key={adv.id}
                        className={`mt-3 rounded-md border p-3 text-xs flex items-start gap-2 leading-relaxed ${
                          isDirectOperator
                            ? 'border-error-300 bg-error-50 text-error-900'
                            : 'border-warning-300 bg-warning-50 text-warning-900'
                        }`}
                      >
                        <AlertTriangle
                          className="w-4 h-4 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <p>
                          {isDirectOperator
                            ? copy(
                                `CGS Siquijor ${adv.advisoryNumber} (${formatIsoDate(adv.issuedAt.slice(0, 10), false)}): ${adv.operator}’s ${adv.vessel} (${adv.route}, ${formatIsoDate(date, false)}${timeText ? ` · ${timeText}` : ''}) is temporarily cancelled for New Year’s Day. Confirm all ${f.operator} ${portLabel} sailings before travel.`,
                                `CGS Siquijor ${adv.advisoryNumber} (${formatIsoDate(adv.issuedAt.slice(0, 10), true)}): Temporaryong gikanselar ang ${adv.vessel} sa ${adv.operator} (${adv.route}, ${formatIsoDate(date, true)}${timeText ? ` · ${timeText}` : ''}) alang sa Bag-ong Tuig. Kumpirmaha ang tanang biyahe sa ${f.operator} sa ${portLabel} sa dili pa mobiyahe.`
                              )
                            : copy(
                                `Confirm before travel: CGS Siquijor ${adv.advisoryNumber} temporarily cancels ${adv.operator}’s ${adv.vessel} (${adv.route}, ${formatIsoDate(date, false)}${timeText ? ` · ${timeText}` : ''}) for New Year’s Day. The advisory does not name ${f.operator}—confirm directly with the operator before heading to the port.`,
                                `Kumpirmaha sa dili pa mobiyahe: Temporaryong gikanselar sa CGS Siquijor ${adv.advisoryNumber} ang ${adv.vessel} sa ${adv.operator} (${adv.route}, ${formatIsoDate(date, true)}${timeText ? ` · ${timeText}` : ''}) alang sa Bag-ong Tuig. Wala ginganli ang ${f.operator} sa pahibalo—kumpirmaha direkta sa kompanya sa dili pa moadto sa pantalan.`
                              )}
                        </p>
                      </div>
                    );
                  })}
              <Evidence
                ids={f.sourceIds}
                record={[f.operator, route, frequency].join(' · ')}
              />
            </article>
          );
        })}
      </div>

      <RollingCargoSection />
    </>
  );
}

function RollingCargoSection() {
  const { copy, label, bisaya } = useLanguage();
  const [vehicleQuery, setVehicleQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  if (!rollingCargo?.length) return null;

  const q = vehicleQuery.trim().toLowerCase();

  return (
    <section
      id="lite-ferry-ten-rates"
      className="mt-10 pt-8 border-t border-gray-200 space-y-6"
    >
      {rollingCargo.map(tariff => {
        const categories = [...new Set(tariff.rows.map(r => r.category))];
        const filteredRows = tariff.rows.filter(row => {
          if (selectedCategory && row.category !== selectedCategory) {
            return false;
          }
          if (!q) return true;
          return `${row.vehicle} ${row.category}`.toLowerCase().includes(q);
        });
        const splitRow = tariff.rows.find(
          r => 'larTagbAlt' in r && r.larTagbAlt
        );

        return (
          <div
            key={tariff.id}
            className="rounded-xl border border-gray-200 bg-surface p-5 sm:p-6 shadow-xs space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-700 inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4" aria-hidden="true" />
                  {copy(
                    'Port of Larena counter tariff · As of 20 November 2026',
                    'Taripa sa counter sa Port of Larena · Sukad 20 Nobiyembre 2026'
                  )}
                </p>
                <h2 className="text-2xl font-bold text-gray-900 mt-1">
                  {tariff.vessel} —{' '}
                  {copy(
                    'Passage Promo & Rolling Cargo Rates',
                    'Promo nga Plete ug Taripa sa Rolling Cargo'
                  )}
                </h2>
                <p className="text-sm text-gray-700 mt-1">
                  {tariff.operator} ·{' '}
                  {copy('Larena contact:', 'Kontak sa Larena:')}{' '}
                  <Phone phone={tariff.phone} />
                  {tariff.ppaPhone && (
                    <>
                      {' '}
                      · {copy('PPA listing:', 'Lista sa PPA:')}{' '}
                      <Phone phone={tariff.ppaPhone} />
                    </>
                  )}
                </p>
              </div>
              <Link
                className={`${linkStyle} text-sm font-medium`}
                to="/services/tourism/ports-and-ferries"
              >
                {copy(
                  'Full Ports & Sea Travel guide',
                  'Kompletong giya sa mga pantalan'
                )}{' '}
                →
              </Link>
            </div>

            {tariff.passagePromo && (
              <div className="rounded-lg border border-primary-100 bg-primary-50/60 p-4 space-y-3">
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    {bisaya
                      ? tariff.passagePromo.cebTitle
                      : tariff.passagePromo.title}
                  </h3>
                  <p className="text-xs text-gray-700 mt-0.5">
                    {copy(
                      'Reduced passenger passage rates on Tagbilaran–Larena–Plaridel & vice versa effective 20 November 2026 due to fuel oil price decrease. Larena–Cebu passenger fares are not listed on this poster; confirm directly with the Larena counter.',
                      'Gipakunhorang plete sa pasahero sa rutang Tagbilaran–Larena–Plaridel ug pabalik sugod 20 Nobiyembre 2026 tungod sa pag-ubos sa presyo sa fuel oil. Wala malista niini nga poster ang plete sa pasahero paingon sa Cebu; kumpirmaha sa counter sa Larena.'
                    )}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-primary-200 text-xs uppercase tracking-wide text-gray-700">
                        <th className="py-2 pr-4 font-semibold">
                          {copy('Route (vice versa)', 'Ruta (ug pabalik)')}
                        </th>
                        <th className="py-2 px-3 font-semibold text-right">
                          {label('Standard Class')}
                        </th>
                        <th className="py-2 pl-3 font-semibold text-right">
                          {label('Tourist Class')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-100 tabular-nums">
                      {tariff.passagePromo.routes.map(pr => (
                        <tr key={pr.route}>
                          <td className="py-2 pr-4 font-medium text-gray-900">
                            {pr.route}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-primary-900">
                            ₱{pr.standard.toLocaleString('en-PH')}
                          </td>
                          <td className="py-2 pl-3 text-right font-semibold text-primary-900">
                            ₱{pr.tourist.toLocaleString('en-PH')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {copy(
                      'Rolling Cargo Rates (Vehicles & Heavy Equipment)',
                      'Taripa sa Rolling Cargo (Mga Sakyanan ug Ekipo)'
                    )}
                  </h3>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {copy(
                      `As of 20 November 2026 · Minimum: ₱${tariff.minimum.toLocaleString('en-PH')} · All rates include Documentary Stamp. Confirm current vehicle measurements and booking slots at the Larena counter.`,
                      `Sukad 20 Nobiyembre 2026 · Minimum: ₱${tariff.minimum.toLocaleString('en-PH')} · Apil na ang Doc. Stamp sa tanang presyo. Kumpirmaha ang sukod sa sakyanan ug booking sa counter sa Larena.`
                    )}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-medium text-gray-800 block">
                  {copy(
                    'Filter by vehicle type',
                    'Pangita og klase sa sakyanan'
                  )}
                  <input
                    type="search"
                    value={vehicleQuery}
                    onChange={e => setVehicleQuery(e.target.value)}
                    placeholder={copy(
                      'e.g. motorcycle, sedan, pickup, bongo, 6 wheeler, trailer…',
                      'pananglitan: motorcycle, sedan, pickup, bongo, 6 wheeler, trailer…'
                    )}
                    className={inputStyle}
                  />
                </label>
                <label className="text-xs font-medium text-gray-800 block">
                  {copy('Vehicle group', 'Grupo sa sakyanan')}
                  <select
                    value={selectedCategory}
                    onChange={e => setSelectedCategory(e.target.value)}
                    className={inputStyle}
                  >
                    <option value="">
                      {copy('All vehicle groups', 'Tanang klase sa sakyanan')}
                    </option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>
                        {label(cat)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wide text-gray-700">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">
                        {copy('Vehicle / Cargo Class', 'Sakyanan / Kargamento')}
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Larena ↔ Plaridel
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Larena ↔ Tagbilaran
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Larena ↔ Cebu
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 tabular-nums">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-4 px-3 text-center text-gray-600"
                        >
                          {copy(
                            'No matching vehicle category. Clear the search filter to view all 16 classes.',
                            'Walay nitugma nga klase sa sakyanan. Limpyohi ang pagsala aron makita ang tanang 16 ka klase.'
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map(row => {
                        const hasAlt = 'larTagbAlt' in row && row.larTagbAlt;
                        return (
                          <tr key={row.vehicle} className="hover:bg-gray-50">
                            <td className="py-2.5 px-3 font-medium text-gray-900">
                              <div>{row.vehicle}</div>
                              <div className="text-xs text-gray-500 font-normal">
                                {label(row.category)}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                              ₱{row.larPlar.toLocaleString('en-PH')}
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                              {hasAlt
                                ? `₱${row.larTagbAlt.toLocaleString('en-PH')} / ₱${row.larTagb.toLocaleString('en-PH')}*`
                                : `₱${row.larTagb.toLocaleString('en-PH')}`}
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                              ₱{row.larCebu.toLocaleString('en-PH')}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {splitRow && 'noteEn' in splitRow && (
                <p className="text-xs text-gray-600">
                  * {bisaya ? splitRow.noteCeb : splitRow.noteEn}
                </p>
              )}
            </div>

            <Evidence
              ids={tariff.sourceIds}
              record={`${tariff.vessel} · Rolling Cargo & Passage Promo (as of ${tariff.asOf})`}
            />
          </div>
        );
      })}
    </section>
  );
}
