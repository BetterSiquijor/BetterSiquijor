import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router';
import { municipalities } from '../../../data/records/census.json';
import { useLanguage } from '../../hooks/useLanguage';
import { useClock } from '../../hooks/useClock';
import { useFilters } from '../../hooks/useFilters';
import { calendarFor, calendarPath, kinds, onDay } from '../../lib/calendar';
import { manilaDay, isDay, shiftDay } from '../../lib/manila';
import { formatIsoDate, formatTownScope } from '../../lib/updates';
import { Select, Evidence } from './Controls';
import Directory from './Directory';

export default function Calendar() {
  const { copy, label, bisaya } = useLanguage();
  const now = useClock();
  const today = manilaDay(now);
  const { get, set, setMany } = useFilters();
  const town = municipalities.find(m => m.name === get('town'))?.name || '';
  const archive =
    get('view') === 'directory' || get('q') || get('month') || get('type');
  const day = isDay(get('day')) ? get('day') : '';
  const first = day
    ? day.slice(0, 7) + '-01'
    : isDay(get('period') + '-01')
      ? get('period') + '-01'
      : today.slice(0, 7) + '-01';
  const previous = shiftDay(first, -1).slice(0, 7);
  const next = shiftDay(first, 32).slice(0, 7);
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  const count = last.getUTCDate();
  const leading = new Date(first).getUTCDay();
  const month =
    label(
      new Date(first).toLocaleString('en', { month: 'long', timeZone: 'UTC' })
    ) +
    ' ' +
    first.slice(0, 4);
  const kind = Object.hasOwn(kinds, get('kind')) ? get('kind') : '';
  const all = calendarFor(town).filter(e => !kind || e.kind === kind);
  const dates = Array.from({ length: count }, (_, i) => shiftDay(first, i));
  const visible = all.filter(e =>
    day ? onDay(e, day) : e.end >= first && e.start <= dates[count - 1]
  );
  const prior = [...all].reverse().find(e => e.end < first);
  const jump = all.find(e => e.start > dates[count - 1]);
  const go = (period: string) => setMany({ period, day: '' });
  const button =
    'rounded-lg border border-primary-200 px-3 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50';
  const locale = bisaya ? 1 : 0;
  return (
    <>
      <nav
        aria-label={copy('Calendar views', 'Mga talan-awon sa kalendaryo')}
        className="mb-5 flex flex-wrap gap-2"
      >
        {[
          { directory: false, name: copy('Calendar', 'Kalendaryo') },
          {
            directory: true,
            name: copy(
              'Festivals & event directory',
              'Mga pista ug listahan sa kalihokan'
            ),
          },
        ].map(({ directory, name }) => (
          <Link
            key={name}
            aria-current={!!archive === directory ? 'page' : undefined}
            className={
              !!archive === directory
                ? 'rounded-lg bg-primary-600 px-3 py-2 text-sm font-semibold text-white'
                : button
            }
            to={calendarPath + (directory ? '?view=directory' : '')}
          >
            {name}
          </Link>
        ))}
      </nav>
      {archive ? (
        <Directory slug="events" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 mb-6 max-w-2xl">
            <Select
              label={copy('Municipality', 'Lungsod')}
              options={municipalities.map(m => m.name)}
              all={copy('All towns', 'Tanang lungsod')}
              value={town}
              onChange={value => set('town', value)}
            />
            <label className="text-sm font-medium">
              {copy('Show', 'Ipakita')}
              <select
                className="block mt-1 rounded-md w-full bg-surface border border-gray-300 p-2.5 text-base"
                value={kind}
                onChange={e => set('kind', e.target.value)}
              >
                <option value="">
                  {copy('All dates and notices', 'Tanang petsa ug pahibalo')}
                </option>
                {Object.entries(kinds).map(([key, names]) => (
                  <option key={key} value={key}>
                    {names[locale]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,25rem)_1fr]">
            <div className="min-w-0 rounded-2xl border border-gray-200 p-3 sm:p-5">
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  aria-label={copy('Previous month', 'Miaging bulan')}
                  className={button}
                  onClick={() => go(previous)}
                >
                  <ChevronLeft className="size-5" />
                </button>
                <h2
                  className="font-bold text-base sm:text-lg text-center"
                  aria-live="polite"
                >
                  {month}
                </h2>
                <button
                  type="button"
                  aria-label={copy('Next month', 'Sunod bulan')}
                  className={button}
                  onClick={() => go(next)}
                >
                  <ChevronRight className="size-5" />
                </button>
              </div>
              <div className="grid grid-cols-7 text-center mt-3 text-sm">
                {(bisaya
                  ? ['Dom', 'Lun', 'Mar', 'Miy', 'Huw', 'Biy', 'Sab']
                  : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
                ).map(d => (
                  <span className="py-2 text-xs text-gray-600" key={d}>
                    {d}
                  </span>
                ))}
                {dates.map((d, i) => {
                  const total = all.filter(e => onDay(e, d)).length;
                  const selected = d === day;
                  return (
                    <button
                      type="button"
                      key={d}
                      aria-label={
                        formatIsoDate(d, bisaya) +
                        ' · ' +
                        total +
                        copy(' entries', ' ka rekord')
                      }
                      aria-pressed={selected}
                      aria-current={d === today ? 'date' : undefined}
                      className={
                        'relative min-h-11 rounded-lg ' +
                        (selected
                          ? 'bg-primary-600 text-white'
                          : (d === today
                              ? 'ring-1 ring-inset ring-primary-500 '
                              : '') +
                            'hover:bg-primary-50 ' +
                            (total
                              ? 'font-bold text-primary-700'
                              : 'text-gray-700'))
                      }
                      style={!i ? { gridColumnStart: leading + 1 } : undefined}
                      onClick={() =>
                        setMany({
                          day: selected ? '' : d,
                          period: first.slice(0, 7),
                        })
                      }
                    >
                      {i + 1}
                      {total > 0 && (
                        <span className="absolute left-1/2 -translate-x-1/2 bottom-1.5 size-1.5 rounded-full bg-current" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 items-center justify-between">
                <button
                  type="button"
                  className={button}
                  onClick={() => setMany({ day: today, period: '' })}
                >
                  {copy('Today', 'Karon')}
                </button>
                {day && (
                  <button
                    type="button"
                    className={button}
                    onClick={() => go(first.slice(0, 7))}
                  >
                    {copy('Whole month', 'Tibuok bulan')}
                  </button>
                )}
                <span className="text-xs text-gray-600">
                  {copy('Philippine time', 'Oras sa Pilipinas')}
                </span>
              </div>
            </div>
            <section className="min-w-0">
              <h2 className="flex items-center gap-2 font-semibold text-xl">
                <CalendarDays className="size-5 text-primary-600" />
                {day ? formatIsoDate(day, bisaya) : month} · {visible.length}
              </h2>
              <p className="text-sm mt-2 text-gray-700">
                {copy(
                  'Includes island-wide notices. Confirm schedules and deadlines with the organizer.',
                  'Apil ang mga pahibalo sa tibuok isla. Kumpirmaha ang iskedyul ug mga takdang petsa sa tig-organisa.'
                )}
              </p>
              {!visible.length && (
                <p role="status" className="my-5 font-medium">
                  {copy(
                    'No dated entries for this selection.',
                    'Walay rekord sa napiling petsa.'
                  )}
                </p>
              )}
              <ul className="divide-y divide-gray-200">
                {visible.map(e => (
                  <li key={e.id} className="py-4 space-y-2">
                    <p className="text-sm font-semibold text-primary-700">
                      {formatIsoDate(e.start, bisaya)}
                      {e.end !== e.start
                        ? ' – ' + formatIsoDate(e.end, bisaya)
                        : ''}{' '}
                      · {kinds[e.kind][locale]}
                    </p>
                    <h3 className="font-bold">
                      {bisaya && e.cebTitle ? e.cebTitle : e.title}
                    </h3>
                    <p className="text-xs font-medium text-gray-600">
                      {formatTownScope(e.towns, bisaya)}
                      {(e.endsAt
                        ? Date.parse(e.endsAt) <= now
                        : e.end < today) && copy(' · Past', ' · Milabay')}
                    </p>
                    {e.en && (
                      <p className="text-sm text-gray-700">
                        {bisaya ? e.ceb : e.en}
                      </p>
                    )}
                    <Link
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline"
                      to={e.to}
                    >
                      {copy('View details', 'Tan-awa ang detalye')}{' '}
                      <ArrowRight className="size-4" />
                    </Link>
                    {e.sourceIds && (
                      <Evidence ids={e.sourceIds} record={e.title} />
                    )}
                  </li>
                ))}
              </ul>
              {!visible.length && prior && (
                <button
                  type="button"
                  className={button + ' mr-2 mb-2'}
                  onClick={() => go(prior.end.slice(0, 7))}
                >
                  ← {copy('Earlier entries', 'Naunang mga rekord')} ·{' '}
                  {formatIsoDate(prior.end, bisaya)}
                </button>
              )}
              {jump && (
                <button
                  className={button}
                  type="button"
                  onClick={() => go(jump.start.slice(0, 7))}
                >
                  {copy('Next listed month', 'Sunod nga bulan nga may rekord')}{' '}
                  · {formatIsoDate(jump.start, bisaya)} →
                </button>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
