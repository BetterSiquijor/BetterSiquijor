import updatesData from '../../data/derived/updates.json';
import { manilaDay, isDay } from './manila';

export type UpdateCategoryId =
  | 'Road & Bridge'
  | 'Power & Utilities'
  | 'Transport & Ferries'
  | 'Local Ordinance'
  | 'Civic & Public Services';

export type UpdateUrgency = 'advisory' | 'update' | 'new-guide';

export interface UpdateHighlight {
  en: string;
  ceb: string;
}

export interface UpdateItem {
  id: string;
  publishedAt: string;
  effectiveDate: string | null;
  endsOn?: string;
  startsAt?: string;
  endsAt?: string;
  category: UpdateCategoryId;
  urgency: UpdateUrgency;
  towns: string[];
  title: string;
  cebTitle: string;
  summary: string;
  cebSummary: string;
  highlights?: UpdateHighlight[];
  to: string;
  ctaEn: string;
  ctaCeb: string;
  secondaryTo?: string;
  secondaryEn?: string;
  secondaryCeb?: string;
  sourceName: string;
  sourceUrl: string;
}

export interface UpdateCategoryMeta {
  id: UpdateCategoryId;
  ceb: string;
}

export function coversTown(towns: string[], town: string) {
  return !town || towns.length === 0 || towns.includes(town);
}

export function advisoryPeriod(item: UpdateItem, now: number) {
  if (item.urgency !== 'advisory') return null;
  const today = manilaDay(now);
  const [start, end] = (item.effectiveDate || '').split(' to ');
  const lastDay = item.endsOn || (end && isDay(end) ? end : undefined);
  if (item.endsAt ? now >= Date.parse(item.endsAt) : lastDay && today > lastDay)
    return 'past';
  if (
    item.startsAt
      ? now < Date.parse(item.startsAt)
      : isDay(start) && today < start
  )
    return 'upcoming';
  return lastDay || item.endsAt ? 'current' : 'open';
}

export function scheduledAdvisory(item: UpdateItem, now: number) {
  const period = advisoryPeriod(item, now);
  return period === 'upcoming' || period === 'current';
}

export const periods = {
  scheduled: ['Current and upcoming', 'Karon ug umaabot'],
  current: ['Current period', 'Sakop sa takdang panahon'],
  upcoming: ['Upcoming', 'Umaabot'],
  open: ['No end date listed', 'Walay petsa sa pagtapos'],
  past: ['Past notice', 'Milabay nga pahibalo'],
} as const;

export function periodLabel(item: UpdateItem, now: number, bisaya: boolean) {
  const period = advisoryPeriod(item, now);
  return period ? periods[period][bisaya ? 1 : 0] : '';
}

export const UPDATE_CATEGORIES: UpdateCategoryMeta[] =
  updatesData.categories.map(c => ({
    id: c.id as UpdateCategoryId,
    ceb: c.ceb,
  }));

export const UPDATES_REVIEWED_AT: string = updatesData.reviewedAt;

/**
 * Updates sorted newest-first by publishedAt while preserving editorial
 * priority order for items published on the same date.
 */
export const ALL_UPDATES: UpdateItem[] = (updatesData.updates as UpdateItem[])
  .map((item, index) => ({ item, index }))
  .sort((a, b) => {
    const dateCmp = b.item.publishedAt.localeCompare(a.item.publishedAt);
    return dateCmp !== 0 ? dateCmp : a.index - b.index;
  })
  .map(entry => entry.item);

const EN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const CEB_MONTHS = [
  'Ene',
  'Peb',
  'Mar',
  'Abr',
  'May',
  'Hun',
  'Hul',
  'Ago',
  'Sep',
  'Okt',
  'Nob',
  'Dis',
];

export function formatIsoDate(iso: string, bisaya: boolean): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const months = bisaya ? CEB_MONTHS : EN_MONTHS;
  if (monthIdx < 0 || monthIdx > 11) return iso;
  return `${months[monthIdx]} ${day}, ${year}`;
}

export function formatEffectiveDate(
  effectiveDate: string | null,
  bisaya: boolean
): string | null {
  if (!effectiveDate) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) {
    return formatIsoDate(effectiveDate, bisaya);
  }
  const rangeMatch = effectiveDate.match(
    /^(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})$/
  );
  if (rangeMatch) {
    return `${formatIsoDate(rangeMatch[1], bisaya)} – ${formatIsoDate(rangeMatch[2], bisaya)}`;
  }
  const monthMatch = effectiveDate.match(/^(\d{4})-(\d{2})$/);
  if (monthMatch) {
    const idx = Number(monthMatch[2]) - 1;
    const months = bisaya ? CEB_MONTHS : EN_MONTHS;
    if (idx >= 0 && idx <= 11) return `${months[idx]} ${monthMatch[1]}`;
  }
  return effectiveDate;
}

export function formatTownScope(towns: string[], bisaya: boolean): string {
  if (towns.length === 0 || towns.length >= 6) {
    return bisaya ? 'Tibuok isla' : 'Island-wide';
  }
  return towns.join(', ');
}

export function getCategoryLabel(
  category: UpdateCategoryId,
  bisaya: boolean
): string {
  if (!bisaya) return category;
  return UPDATE_CATEGORIES.find(c => c.id === category)?.ceb || category;
}
