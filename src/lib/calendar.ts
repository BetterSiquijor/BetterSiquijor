import { listings, power } from '../../data/records/community.json';
import { ALL_UPDATES, coversTown } from './updates';
import { formatTime } from './formatTime';

export const calendarPath = '/services/tourism/events';
export const kinds = {
  event: ['Event', 'Kalihokan'],
  deadline: ['Application deadline', 'Kataposang adlaw sa pag-apply'],
  exam: ['Scheduled exam', 'Iskedyul sa eksaminasyon'],
  travel: ['Ferry advisory', 'Pahibalo sa barko'],
  power: ['Power notice', 'Pahibalo sa kuryente'],
} as const;
interface DayEntry {
  id: string;
  kind: keyof typeof kinds;
  start: string;
  end: string;
  towns: string[];
  title: string;
  cebTitle?: string;
  en?: string;
  ceb?: string;
  sourceIds?: string[];
  to: string;
  endsAt?: string;
}

const entries: DayEntry[] = [];
for (const e of listings.events) {
  if (!e.eventStart) continue;
  entries.push({
    ...e,
    kind: 'event',
    start: e.eventStart,
    end: e.eventEnd || e.eventStart,
    towns: e.town ? [e.town] : [],
    to: e.localPage || calendarPath + '?q=' + encodeURIComponent(e.title),
  });
}
for (const s of listings.scholarships) {
  for (const kind of ['deadline', 'exam'] as const) {
    const day = kind === 'deadline' ? s.deadline : s.examDate;
    if (!day || (kind === 'deadline' && s.closed)) continue;
    entries.push({
      ...s,
      id: kind + '-' + s.id,
      kind,
      start: day,
      end: day,
      towns: s.town ? [s.town] : [],
      to: '/services/education/scholarships?q=' + encodeURIComponent(s.title),
    });
  }
}
for (const u of ALL_UPDATES) {
  if (
    u.category === 'Transport & Ferries' &&
    u.urgency === 'advisory' &&
    u.endsOn &&
    u.effectiveDate
  ) {
    entries.push({
      id: u.id,
      kind: 'travel',
      start: u.effectiveDate,
      end: u.endsOn,
      towns: u.towns,
      title: u.title,
      cebTitle: u.cebTitle,
      to: '/updates#' + u.id,
    });
  }
}
for (const n of power.notices) {
  if (!n.start || !n.end) continue;
  const time =
    formatTime(n.start.slice(11, 16)) + ' – ' + formatTime(n.end.slice(11, 16));
  entries.push({
    id: n.id,
    kind: 'power',
    start: n.start.slice(0, 10),
    end: n.end.slice(0, 10),
    endsAt: n.end,
    towns: n.towns,
    title: 'PROSIELCO · ' + time,
    en: n.en,
    ceb: n.ceb,
    sourceIds: n.sourceIds,
    to:
      '/services/citizen-services/brownouts' +
      (n.towns.length === 1 ? '?town=' + encodeURIComponent(n.towns[0]) : ''),
  });
}

entries.sort((a, b) => a.start.localeCompare(b.start));
export function calendarFor(town: string) {
  return entries.filter(e => coversTown(e.towns, town));
}
export function onDay(item: DayEntry, day: string) {
  return item.start <= day && item.end >= day;
}
