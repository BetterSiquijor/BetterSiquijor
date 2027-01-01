import { ferries, ferryAdvisories } from '../../data/records/community.json';
import { manilaDay, manilaMinutes } from './manila';

export type FerryRoute = { from: string; to: string };
type Listing = (typeof ferries)[number];

export const ferryPath = '/services/tourism/ferries';
export const specialPortDates = [
  ...new Set(
    ferries.filter(f => f.mode === 'port-board-special').flatMap(f => f.dates)
  ),
].sort();

export function routeUrl({ from, to }: FerryRoute, date?: string) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (date) params.set('date', date);
  return params.size ? ferryPath + '?' + params : ferryPath;
}
export function knownRoute(route: FerryRoute) {
  return ferries.some(f => f.from === route?.from && f.to === route?.to);
}
export function timeToMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function listedOn(f: Listing, date: string) {
  const day = new Date(date + 'T00:00:00Z').getUTCDay();
  return (
    !(f.mode === 'port-board' && specialPortDates.includes(date)) &&
    (!f.days.length || f.days.some(d => d === day)) &&
    (!f.dates.length || f.dates.some(d => d === date))
  );
}

// Don't promote a potentially affected trip. Keep the source listing visible
// with the notice, particularly when a bus connection or direction is unclear.
export function needsConfirmation(f: Listing, time: string, date: string) {
  return ferryAdvisories.some(
    a =>
      a.dates.includes(date) &&
      a.affectedOperators.includes(f.operator) &&
      (!a.counterpartPorts.length ||
        (a.ports.includes(f.from) &&
          a.counterpartPorts.some(p => p === f.to)) ||
        (a.ports.includes(f.to) &&
          a.counterpartPorts.some(p => p === f.from))) &&
      (!a.times.length || a.times.includes(time))
  );
}
export function nextTimeFor(f: Listing, date: string, minutes: number) {
  return f.times.find(
    t => timeToMinutes(t) > minutes && !needsConfirmation(f, t, date)
  );
}

export function nextDeparture(route: FerryRoute, now: number) {
  const date = manilaDay(now);
  const minutes = manilaMinutes(now);
  return ferries
    .filter(
      f =>
        (!route.from || route.from === f.from) &&
        (!route.to || route.to === f.to) &&
        listedOn(f, date)
    )
    .flatMap(f => {
      const time = nextTimeFor(f, date, minutes);
      return time
        ? [
            {
              from: f.from,
              to: f.to,
              operator: f.operator,
              time,
              diff: timeToMinutes(time) - minutes,
            },
          ]
        : [];
    })
    .sort((a, b) => a.diff - b.diff)[0];
}
