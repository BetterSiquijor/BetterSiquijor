import { Link } from 'react-router';
import {
  CalendarDays,
  ChevronRight,
  MapPin,
  Megaphone,
  Phone,
  Ship,
  Zap,
} from 'lucide-react';
import { power } from '../../../data/records/community.json';
import { useClock } from '../../hooks/useClock';
import { useHomeArea } from '../../hooks/useHomeArea';
import { useLanguage } from '../../hooks/useLanguage';
import { useSavedRoutes } from '../../hooks/useSavedRoutes';
import { calendarFor, calendarPath, kinds, onDay } from '../../lib/calendar';
import { ferryPath, nextDeparture, routeUrl } from '../../lib/ferries';
import { formatTime } from '../../lib/formatTime';
import { manilaDay } from '../../lib/manila';
import {
  ALL_UPDATES,
  scheduledAdvisory,
  coversTown,
  formatEffectiveDate,
  formatIsoDate,
} from '../../lib/updates';
import LiveIslandBar from './LiveIslandBar';

const latestRate = [...power.months].sort((a, b) =>
  b.month.localeCompare(a.month)
)[0];
export default function Today() {
  const { copy, bisaya } = useLanguage();
  const { homeArea } = useHomeArea();
  const { routes } = useSavedRoutes();
  const now = useClock();
  const today = manilaDay(now);
  const town = homeArea?.municipality || '';
  const barangay = homeArea?.barangayName || '';
  const scope = town ? '?town=' + encodeURIComponent(town) : '';
  const pending = power.notices.filter(
    n =>
      n.start &&
      n.end &&
      Date.parse(n.end) > now &&
      n.start.slice(0, 10) <= today &&
      coversTown(n.towns, town) &&
      (!barangay ||
        !n.barangays.length ||
        n.barangays.some(b => b === barangay))
  );
  const notices = ALL_UPDATES.filter(
    u => coversTown(u.towns, town) && scheduledAdvisory(u, now)
  );
  const nextEntry = calendarFor(town).find(
    e => e.kind !== 'power' && e.kind !== 'travel' && e.end >= today
  );
  const nextDate =
    nextEntry && (onDay(nextEntry, today) ? today : nextEntry.start);
  const selected = routes[0];
  const departure = selected && nextDeparture(selected, now);
  const cards = [
    {
      Icon: Ship,
      title: copy('Ferry schedule', 'Iskedyul sa barko'),
      url: selected ? routeUrl(selected) : ferryPath,
      detail: selected
        ? selected.from + ' → ' + selected.to
        : copy('Find a departure', 'Pangita og biyahe'),
      note: selected
        ? departure
          ? copy('Next listed', 'Sunod nga nalista') +
            ' · ' +
            formatTime(departure.time) +
            ' · ' +
            departure.operator
          : copy(
              'Check timetable and notices',
              'Susiha ang iskedyul ug pahibalo'
            )
        : copy('Save your usual route', 'I-save ang imong ruta'),
    },
    {
      Icon: Zap,
      title: copy('Electricity', 'Kuryente'),
      url:
        '/services/citizen-services/brownouts' +
        scope +
        (barangay ? '&barangay=' + encodeURIComponent(barangay) : ''),
      detail: pending.length
        ? copy('Check today’s schedule', 'Susiha ang iskedyul karon')
        : copy(
            'No further interruptions listed today',
            'Wala nay gitakdang brownout nga nalista karon'
          ),
      note: latestRate
        ? copy('Residential', 'Panimalay') +
          ' · ' +
          formatEffectiveDate(latestRate.month, bisaya) +
          ' · ₱' +
          latestRate.rates[0] +
          '/kWh'
        : '',
    },
    {
      Icon: Megaphone,
      title: copy('Advisories', 'Mga pahibalo'),
      url:
        '/updates' +
        scope +
        (notices.length ? (scope ? '&' : '?') + 'period=scheduled' : ''),
      detail: notices.length
        ? copy(
            notices.length + ' current or upcoming',
            notices.length + ' karon o umaabot'
          )
        : copy('Check local notices', 'Susiha ang mga pahibalo'),
      note: town
        ? copy(town + ' and island-wide', town + ' ug tibuok isla')
        : copy('Across all six towns', 'Sa unom ka lungsod'),
    },
    {
      Icon: CalendarDays,
      title: copy('Local calendar', 'Kalendaryo'),
      url:
        calendarPath +
        scope +
        (nextDate ? (scope ? '&' : '?') + 'day=' + nextDate : ''),
      detail: nextEntry
        ? bisaya && nextEntry.cebTitle
          ? nextEntry.cebTitle
          : nextEntry.title
        : copy('Browse events', 'Mga kalihokan'),
      note:
        nextEntry && nextDate
          ? kinds[nextEntry.kind][bisaya ? 1 : 0] +
            ' · ' +
            formatIsoDate(nextDate, bisaya)
          : copy('Events and deadlines', 'Mga kalihokan ug takdang petsa'),
    },
  ];
  return (
    <section
      className="container mx-auto pt-6 sm:pt-8"
      aria-labelledby="today-heading"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-3">
        <h2 id="today-heading" className="scroll-mt-24" tabIndex={-1}>
          {copy('Today in Siquijor', 'Karon sa Siquijor')}
        </h2>
        <Link to="#my-area" className="home-action">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {town
            ? [barangay, town].filter(Boolean).join(', ')
            : copy('Choose my area', 'Pilia ang akong lugar')}{' '}
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          to={
            '/hotlines' +
            (town ? '?municipality=' + encodeURIComponent(town) : '')
          }
          className="ml-auto inline-flex items-center gap-2 py-2 text-red-700 text-sm font-bold hover:underline"
        >
          <Phone className="size-4" aria-hidden="true" />
          {copy('Emergency hotlines', 'Mga hotline')}
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.85fr)_minmax(340px,1fr)]">
        <div className="grid grid-cols-1 min-[370px]:grid-cols-2 rounded-2xl overflow-hidden border border-gray-200 bg-gray-200 gap-px">
          {cards.map(({ Icon, title, url, detail, note }) => (
            <Link
              key={title}
              to={url}
              className="group min-w-0 bg-surface p-3.5 sm:p-5 hover:bg-primary-50"
            >
              <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-primary-700">
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {title}
                <ChevronRight
                  className="size-4 shrink-0 ml-auto"
                  aria-hidden="true"
                />
              </span>
              <span className="block text-sm sm:text-lg font-bold leading-snug mt-2 tracking-tight group-hover:underline">
                {detail}
              </span>
              <span className="block mt-1 text-xs sm:text-sm text-gray-700">
                {note}
              </span>
            </Link>
          ))}
        </div>
        <LiveIslandBar />
      </div>
      {routes.length > 1 && (
        <div className="flex flex-wrap mt-2 gap-x-4 items-center text-sm">
          <span className="font-semibold">
            {copy('Other saved routes', 'Ubang gi-save nga ruta')}
          </span>
          {routes.slice(1).map(r => (
            <Link
              key={routeUrl(r)}
              className="py-2 text-primary-700 underline"
              to={routeUrl(r)}
            >
              {r.from} → {r.to}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
