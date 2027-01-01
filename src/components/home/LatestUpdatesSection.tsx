import { useClock } from '../../hooks/useClock';
import { useHomeArea } from '../../hooks/useHomeArea';
import { Link } from 'react-router';
import { ArrowRight, ChevronRight } from 'lucide-react';
import {
  ALL_UPDATES,
  advisoryPeriod,
  coversTown,
  periodLabel,
  formatIsoDate,
  formatTownScope,
  getCategoryLabel,
} from '../../lib/updates';
import { CategoryIcon, UrgencyBadge } from '../UpdateBadges';
import { useLanguage } from '../../hooks/useLanguage';

export default function LatestUpdatesSection() {
  const { bisaya, copy, label } = useLanguage();
  const now = useClock();
  const { homeArea } = useHomeArea();
  const town = homeArea?.municipality || '';
  const items = ALL_UPDATES.filter(
    item => coversTown(item.towns, town) && advisoryPeriod(item, now) !== 'past'
  );
  const priority = (item: (typeof items)[number]) =>
    advisoryPeriod(item, now) === 'current'
      ? 0
      : advisoryPeriod(item, now) === 'upcoming'
        ? 1
        : 2;
  items.sort((a, b) => priority(a) - priority(b));

  return (
    <section id="latest-updates" className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
        <h2>{label('Latest updates')}</h2>
        <Link to="/updates" className="home-action">
          {copy('All updates', 'Tanang balita')}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {town && (
        <p className="text-sm text-gray-700">
          {copy(town + ' and island-wide updates', town + ' ug tibuok isla')}
        </p>
      )}
      {!items.length && (
        <p>{copy('No matching updates.', 'Walay nagtugmang balita.')}</p>
      )}
      <ul className="divide-y divide-gray-200">
        {items.slice(0, 4).map(item => (
          <li key={item.id}>
            <Link
              to={item.urgency === 'advisory' ? '/updates#' + item.id : item.to}
              className="group flex items-center justify-between gap-3 py-5 sm:gap-5"
            >
              <div className="flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[.8rem] text-gray-600 sm:gap-x-3">
                  {item.urgency === 'update' ? (
                    <span className="inline-flex items-center gap-1.5 font-bold text-primary-700">
                      <CategoryIcon
                        category={item.category}
                        className="size-4"
                      />
                      {getCategoryLabel(item.category, bisaya)}
                    </span>
                  ) : (
                    <UrgencyBadge
                      urgency={item.urgency}
                      bisaya={bisaya}
                      compact
                    />
                  )}
                  {item.urgency === 'advisory' && (
                    <span className="font-semibold">
                      {periodLabel(item, now, bisaya)}
                    </span>
                  )}
                  <time
                    dateTime={item.publishedAt}
                    className="border-l border-gray-300 pl-2 sm:pl-3"
                  >
                    {formatIsoDate(item.publishedAt, bisaya)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>{formatTownScope(item.towns, bisaya)}</span>
                </div>
                <h3 className="text-base leading-snug font-semibold tracking-[-.015em] text-gray-900 group-hover:text-primary-700 group-hover:underline sm:text-lg">
                  {bisaya ? item.cebTitle : item.title}
                </h3>
              </div>
              <ChevronRight
                className="size-5 shrink-0 text-primary-600"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
