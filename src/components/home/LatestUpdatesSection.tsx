import { Link } from 'react-router';
import { ArrowRight, Calendar, MapPin, Newspaper } from 'lucide-react';
import {
  ALL_UPDATES,
  formatEffectiveDate,
  formatIsoDate,
  formatTownScope,
  getCategoryLabel,
} from '../../lib/updates';
import { CategoryIcon, CategoryPill, UrgencyBadge } from '../UpdateBadges';
import { useLanguage } from '../../hooks/useLanguage';
import Section from '../ui/Section';
import { Heading } from '../ui/Heading';
import { Text } from '../ui/Text';

export default function LatestUpdatesSection() {
  const { bisaya, copy } = useLanguage();
  const [featured, ...recent] = ALL_UPDATES.slice(0, 4);

  if (!featured) return null;

  const featuredEffective = formatEffectiveDate(featured.effectiveDate, bisaya);

  return (
    <Section
      id="latest-updates"
      className="bg-gray-50/80 border-b border-gray-200/80 py-10 md:py-12"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-700 flex items-center gap-1.5 mb-1">
            <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
            {copy('Latest on BetterSiquijor', 'Pinakabag-o sa BetterSiquijor')}
          </p>
          <Heading level={2}>
            {copy(
              'Recent Updates & Public Advisories',
              'Bag-ong Balita ug mga Pahibalo'
            )}
          </Heading>
          <Text className="text-gray-600 mt-1 max-w-2xl">
            {copy(
              'Newly verified road closures, power advisories, bus and ferry schedules, and local ordinances across Siquijor.',
              'Bag-ong gisusi nga mga pahibalo sa dalan ug tulay, brownout, biyahe sa bus ug barko, ug ordinansa sa Siquijor.'
            )}
          </Text>
        </div>
        <Link
          to="/updates"
          className="inline-flex items-center justify-center gap-2 rounded-md border border-primary-600 bg-white px-4 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50 transition-colors shrink-0 self-start sm:self-auto"
        >
          <span>
            {copy(
              `All updates (${ALL_UPDATES.length})`,
              `Tanang balita (${ALL_UPDATES.length})`
            )}
          </span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Lead / Featured advisory card */}
        <article className="lg:col-span-5 flex flex-col rounded-xl border border-gray-200 bg-white shadow-xs hover:shadow-md transition-shadow p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs mb-3">
            <UrgencyBadge urgency={featured.urgency} bisaya={bisaya} />
            <CategoryPill category={featured.category} bisaya={bisaya} />
          </div>

          <h3 className="text-xl font-bold text-gray-900 leading-snug">
            <Link
              to={featured.to}
              className="hover:text-primary-700 transition-colors"
            >
              {bisaya ? featured.cebTitle : featured.title}
            </Link>
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600 mt-2">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Added', 'Gidugang')}{' '}
              {formatIsoDate(featured.publishedAt, bisaya)}
            </span>
            {featuredEffective && (
              <span>
                · {copy('Effective', 'Sugod')} {featuredEffective}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {formatTownScope(featured.towns, bisaya)}
            </span>
          </div>

          <p className="text-sm text-gray-700 leading-relaxed mt-3">
            {bisaya ? featured.cebSummary : featured.summary}
          </p>

          {featured.highlights && featured.highlights.length > 0 && (
            <ul className="mt-4 rounded-lg bg-gray-50 border border-gray-200/80 p-3.5 space-y-2 text-xs text-gray-700 list-disc pl-7">
              {featured.highlights.slice(0, 2).map((h, idx) => (
                <li key={idx}>{bisaya ? h.ceb : h.en}</li>
              ))}
            </ul>
          )}

          <div className="mt-auto pt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100">
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to={featured.to}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800 hover:underline"
              >
                {bisaya ? featured.ctaCeb : featured.ctaEn}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              {featured.secondaryTo && featured.secondaryEn && (
                <Link
                  to={featured.secondaryTo}
                  className="text-xs font-medium text-gray-700 hover:text-primary-700 hover:underline"
                >
                  {bisaya
                    ? featured.secondaryCeb || featured.secondaryEn
                    : featured.secondaryEn}
                </Link>
              )}
            </div>
            <span className="text-xs text-gray-500">{featured.sourceName}</span>
          </div>
        </article>

        {/* Recent updates stack */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {recent.map(item => (
            <article
              key={item.id}
              className="group flex-1 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 hover:border-primary-300 hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <UrgencyBadge
                      urgency={item.urgency}
                      bisaya={bisaya}
                      compact
                    />
                    <span className="inline-flex items-center gap-1 text-gray-700 font-medium">
                      <CategoryIcon
                        category={item.category}
                        className="w-3.5 h-3.5 text-primary-600"
                      />
                      {getCategoryLabel(item.category, bisaya)}
                    </span>
                    <span className="text-gray-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-gray-600">
                      {formatTownScope(item.towns, bisaya)}
                    </span>
                  </div>
                  <time
                    dateTime={item.publishedAt}
                    className="text-gray-500 whitespace-nowrap"
                  >
                    {formatIsoDate(item.publishedAt, bisaya)}
                  </time>
                </div>

                <h3 className="text-base font-bold text-gray-900 leading-snug">
                  <Link
                    to={item.to}
                    className="group-hover:text-primary-700 transition-colors"
                  >
                    {bisaya ? item.cebTitle : item.title}
                  </Link>
                </h3>

                <p className="text-sm text-gray-700 mt-1.5 line-clamp-2">
                  {bisaya ? item.cebSummary : item.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-2.5 border-t border-gray-100 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline"
                  >
                    {bisaya ? item.ctaCeb : item.ctaEn}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                  {item.secondaryTo && item.secondaryEn && (
                    <Link
                      to={item.secondaryTo}
                      className="font-medium text-gray-700 hover:text-primary-700 hover:underline"
                    >
                      {bisaya
                        ? item.secondaryCeb || item.secondaryEn
                        : item.secondaryEn}
                    </Link>
                  )}
                </div>
                <span className="text-gray-500">{item.sourceName}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </Section>
  );
}
