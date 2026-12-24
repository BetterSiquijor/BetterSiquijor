import { Link } from 'react-router';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { ALL_UPDATES, formatIsoDate, formatTownScope } from '../../lib/updates';
import { UrgencyBadge } from '../UpdateBadges';
import { useLanguage } from '../../hooks/useLanguage';

export default function LatestUpdatesSection() {
  const { bisaya, copy } = useLanguage();
  if (!ALL_UPDATES.length) return null;

  return (
    <section id="latest-updates" className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          {copy('Updates & advisories', 'Mga balita ug pahibalo')}
        </h2>
        <Link
          to="/updates"
          className="inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-primary-700 hover:underline"
        >
          {copy('All updates', 'Tanang balita')}{' '}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="divide-y divide-gray-200">
        {ALL_UPDATES.slice(0, 4).map(item => (
          <li key={item.id}>
            <Link
              to={item.to}
              className="group flex items-center justify-between gap-4 py-4"
            >
              <div>
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-gray-700">
                  <UrgencyBadge
                    urgency={item.urgency}
                    bisaya={bisaya}
                    compact
                  />
                  <time dateTime={item.publishedAt}>
                    {formatIsoDate(item.publishedAt, bisaya)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>{formatTownScope(item.towns, bisaya)}</span>
                </div>
                <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 group-hover:underline">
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
