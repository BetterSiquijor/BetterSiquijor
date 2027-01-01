import { useClock } from '../hooks/useClock';
import ShareUpdate from '../components/ShareUpdate';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  MapPin,
  Map,
  RotateCcw,
  Route,
  Search,
} from 'lucide-react';
import census from '../../data/records/census.json';
import {
  ALL_UPDATES,
  advisoryPeriod,
  scheduledAdvisory,
  periods,
  periodLabel,
  UPDATE_CATEGORIES,
  UPDATES_REVIEWED_AT,
  formatEffectiveDate,
  formatIsoDate,
  formatTownScope,
  getCategoryLabel,
  type UpdateCategoryId,
} from '../lib/updates';
import { UPDATE_LOCATION_BY_ID } from '../lib/updateMaps';
import {
  CategoryIcon,
  CategoryPill,
  UrgencyBadge,
} from '../components/UpdateBadges';
import { useFilters } from '../hooks/useFilters';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';

const UpdateLocationMap = lazy(
  () => import('../components/maps/UpdateLocationMap')
);

const TOWN_NAMES = census.municipalities.map(m => m.name);

export default function Updates() {
  const { bisaya, copy, label } = useLanguage();
  const { get, set, reset } = useFilters();
  const [selectedMapUpdateId, setSelectedMapUpdateId] = useState<string | null>(
    null
  );

  const [showMap, setShowMap] = useState(false);
  const activeCategory = get('category') as '' | UpdateCategoryId;
  const now = useClock();
  const period = Object.hasOwn(periods, get('period')) ? get('period') : '';
  const activeTown = get('town');
  const query = get('q').slice(0, 120);
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);

  const filtered = ALL_UPDATES.filter(item => {
    if (
      period === 'scheduled'
        ? !scheduledAdvisory(item, now)
        : period && advisoryPeriod(item, now) !== period
    )
      return false;
    if (activeCategory && item.category !== activeCategory) return false;
    if (activeTown === 'island-wide') {
      if (item.towns.length > 0 && item.towns.length < 6) return false;
    } else if (activeTown) {
      if (item.towns.length > 0 && !item.towns.includes(activeTown)) {
        return false;
      }
    }
    if (terms.length > 0) {
      const haystack = [
        item.title,
        item.cebTitle,
        item.summary,
        item.cebSummary,
        item.category,
        getCategoryLabel(item.category, true),
        item.sourceName,
        item.publishedAt,
        item.effectiveDate || '',
        ...item.towns,
        ...(item.highlights || []).flatMap(h => [h.en, h.ceb]),
      ]
        .join(' ')
        .toLowerCase();
      if (!terms.every(term => haystack.includes(term))) return false;
    }
    return true;
  }).sort(
    (a, b) =>
      Number(advisoryPeriod(a, now) === 'past') -
      Number(advisoryPeriod(b, now) === 'past')
  );

  const advisoryCount = ALL_UPDATES.filter(
    item => item.urgency === 'advisory'
  ).length;
  const hasFilters = Boolean(activeCategory || activeTown || query || period);

  function handleShowOnMap(updateId: string) {
    setSelectedMapUpdateId(updateId);
    setShowMap(true);
    document.getElementById('map-toggle')?.scrollIntoView({ block: 'start' });
  }

  function handleJumpToUpdate(updateId: string) {
    const cardEl = document.getElementById(updateId);
    if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <>
      <SEO
        title={copy(
          'Updates & Public Advisories',
          'Mga Bag-ong Balita ug Pahibalo'
        )}
        description={copy(
          'Latest verified Siquijor public advisories, road and bridge detours, PROSIELCO brownout notices, bus and ferry schedules, and municipal ordinances added to BetterSiquijor.',
          'Pinakabag-ong gisusi nga mga pahibalo sa Siquijor bahin sa dalan ug tulay, brownout sa PROSIELCO, iskedyul sa bus ug barko, ug ordinansa sa munisipyo.'
        )}
      />

      <Section>
        <Breadcrumbs
          className="mb-5"
          items={[
            { label: label('Home'), href: '/' },
            { label: copy('Updates & Advisories', 'Mga Balita ug Pahibalo') },
          ]}
        />

        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 border-b border-gray-200">
          <div>
            <Heading>
              {copy(
                'Updates & advisories',
                'Mga Bag-ong Balita ug Pahibalo sa Siquijor'
              )}
            </Heading>
            <p className="text-gray-700 mt-2 max-w-3xl">
              {copy(
                'Check new schedules, road closures, power notices, and public records across Siquijor.',
                'Mga gisusi nga pahibalo, iskedyul sa biyahe, impormasyon sa dalan ug tulay, ug bag-ong gidugang nga mga rekord sa Probinsya sa Siquijor.'
              )}
            </p>
          </div>
          <div className="text-xs text-gray-600 space-y-1 md:text-right shrink-0">
            <p className="font-semibold text-gray-800">
              {copy(
                `${ALL_UPDATES.length} published updates · ${advisoryCount} public advisories`,
                `${ALL_UPDATES.length} ka balita · ${advisoryCount} ka pahibalo sa publiko`
              )}
            </p>
            <p>
              {copy('Last reviewed', 'Kataposang gisusi')}:{' '}
              {formatIsoDate(UPDATES_REVIEWED_AT, bisaya)}
            </p>
          </div>
        </div>

        {/* Filter bar */}
        <div className="mt-6 space-y-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={copy('Filter by topic', 'Sal-a sumala sa hilisgutan')}
          >
            <button
              type="button"
              aria-pressed={!activeCategory}
              onClick={() => set('category', '')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                !activeCategory
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-surface text-gray-800 border-gray-300 hover:bg-primary-50 hover:text-primary-700'
              }`}
            >
              {copy('All topics', 'Tanang hilisgutan')} ({ALL_UPDATES.length})
            </button>
            {UPDATE_CATEGORIES.map(cat => {
              const count = ALL_UPDATES.filter(
                u => u.category === cat.id
              ).length;
              if (count === 0) return null;
              const selected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => set('category', selected ? '' : cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-surface text-gray-800 border-gray-300 hover:bg-primary-50 hover:text-primary-700'
                  }`}
                >
                  <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                  <span>{bisaya ? cat.ceb : cat.id}</span>
                  <span
                    className={selected ? 'text-primary-100' : 'text-gray-500'}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_14rem_auto] gap-3 items-center">
            <div className="relative">
              <Search
                className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="updates-search"
                type="search"
                value={query}
                maxLength={120}
                onChange={e => set('q', e.target.value)}
                aria-label={copy(
                  'Search updates and advisories',
                  'Pangita og balita ug pahibalo'
                )}
                placeholder={copy(
                  'Search bridge, brownout, Ceres, Capilay, Lazi…',
                  'Pangita og tulay, brownout, Ceres, Capilay, Lazi…'
                )}
                className="w-full rounded-md border border-gray-300 bg-surface pl-9 pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
              />
            </div>

            <select
              id="updates-town"
              aria-label={copy(
                'Filter by municipality',
                'Sal-a sumala sa lungsod'
              )}
              value={activeTown}
              onChange={e => set('town', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm text-gray-900 focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
            >
              <option value="">
                {copy('All municipalities', 'Tanang lungsod')}
              </option>
              <option value="island-wide">
                {copy('Island-wide advisories', 'Tibuok isla')}
              </option>
              {TOWN_NAMES.map(town => (
                <option key={town} value={town}>
                  {town}
                </option>
              ))}
            </select>

            <select
              id="updates-period"
              value={period}
              onChange={e => set('period', e.target.value)}
              aria-label={copy('Advisory period', 'Panahon sa pahibalo')}
              className="min-w-0 rounded-md border border-gray-300 bg-surface px-3 py-2 text-sm"
            >
              <option value="">{copy('All updates', 'Tanang balita')}</option>
              {Object.entries(periods).map(([id, names]) => (
                <option key={id} value={id}>
                  {names[bisaya ? 1 : 0]}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-surface px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {copy('Clear', 'Limpyohi')}
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-xs text-gray-600">
          {copy(
            'Periods follow published dates in Philippine time. A past notice does not confirm that service has resumed.',
            'Gibase sa gipatik nga petsa ug oras sa Pilipinas. Ang paglabay sa takdang panahon dili pamatuod nga mibalik ang serbisyo.'
          )}
        </p>
        {/* Interactive updates & detour overview map */}
        <div className="mt-5">
          <button
            type="button"
            id="map-toggle"
            aria-expanded={showMap}
            aria-controls="updates-overview"
            className="inline-flex items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 px-4 py-2.5 text-sm font-bold text-primary-700 hover:bg-primary-100"
            onClick={() => setShowMap(!showMap)}
          >
            <Map className="size-4" aria-hidden="true" />
            {showMap
              ? copy('Hide map', 'Itago ang mapa')
              : copy(
                  'Show updates on the map',
                  'Tan-awa ang mga balita sa mapa'
                )}
          </button>
          <div id="updates-overview" className="mt-4" hidden={!showMap}>
            {showMap && (
              <Suspense
                fallback={
                  <p className="mb-8 text-sm text-gray-600" role="status">
                    {copy(
                      'Loading interactive updates map…',
                      'Gikarga ang interaktibong mapa sa mga balita…'
                    )}
                  </p>
                }
              >
                <UpdateLocationMap
                  mode="feed"
                  visibleUpdateIds={filtered.map(item => item.id)}
                  totalUpdateCount={filtered.length}
                  selectedUpdateId={selectedMapUpdateId}
                  onSelectUpdate={setSelectedMapUpdateId}
                  onJumpToUpdate={handleJumpToUpdate}
                />
              </Suspense>
            )}
          </div>
        </div>

        {/* Feed results */}
        <div className="mt-5 space-y-6" aria-live="polite">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-8 text-center">
              <p className="text-base font-semibold text-gray-900">
                {copy(
                  'No updates match your current filter.',
                  'Walay balita nga mitakdo sa imong gipangita.'
                )}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {copy(
                  'Try clearing your search or choosing another municipality or topic.',
                  'Sulayi ang paglimpyo sa filter o pagpili og laing lungsod o hilisgutan.'
                )}
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 cursor-pointer"
              >
                {copy('Show all updates', 'Ipakita ang tanang balita')}
              </button>
            </div>
          ) : (
            filtered.map(item => {
              const effectiveLabel = formatEffectiveDate(
                item.effectiveDate,
                bisaya
              );
              const mappedLoc = UPDATE_LOCATION_BY_ID[item.id];

              return (
                <article
                  key={item.id}
                  id={item.id}
                  className="scroll-mt-24 grid grid-cols-1 md:grid-cols-[10rem_minmax(0,1fr)] gap-3 md:gap-6 items-start"
                >
                  {/* Date column */}
                  <div className="md:pt-5 md:text-right flex md:flex-col flex-wrap items-center md:items-end gap-x-3 gap-y-1 text-xs text-gray-600">
                    <time
                      dateTime={item.publishedAt}
                      className="font-bold text-sm text-gray-900 inline-flex items-center gap-1.5"
                    >
                      <Calendar
                        className="w-3.5 h-3.5 text-primary-600 md:hidden"
                        aria-hidden="true"
                      />
                      {formatIsoDate(item.publishedAt, bisaya)}
                    </time>
                    {effectiveLabel && (
                      <span className="text-gray-600">
                        {copy('Effective', 'Sugod')}: {effectiveLabel}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-gray-600">
                      <MapPin
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      {formatTownScope(item.towns, bisaya)}
                    </span>
                  </div>

                  {/* Editorial card */}
                  <div className="rounded-xl border border-gray-200 bg-surface p-5 sm:p-6 shadow-xs">
                    <div className="flex flex-wrap items-center gap-2 text-xs mb-3">
                      {advisoryPeriod(item, now) !== 'past' && (
                        <UrgencyBadge urgency={item.urgency} bisaya={bisaya} />
                      )}
                      {item.urgency === 'advisory' && (
                        <span className="rounded-full bg-primary-50 px-2.5 py-1 text-primary-700 font-semibold">
                          {periodLabel(item, now, bisaya)}
                        </span>
                      )}
                      <CategoryPill category={item.category} bisaya={bisaya} />
                    </div>

                    <h2 className="text-xl font-bold text-gray-900 leading-snug">
                      <Link
                        to={item.to}
                        className="hover:text-primary-700 transition-colors"
                      >
                        {bisaya ? item.cebTitle : item.title}
                      </Link>
                    </h2>

                    <p className="text-sm sm:text-base text-gray-700 leading-relaxed mt-2">
                      {bisaya ? item.cebSummary : item.summary}
                    </p>

                    {item.highlights && item.highlights.length > 0 && (
                      <details className="mt-4">
                        <summary className="font-semibold text-sm text-primary-700 hover:underline">
                          {copy('More details', 'Dugang detalye')}
                        </summary>
                        <ul className="mt-3 rounded-lg bg-gray-50 p-4 space-y-2 text-sm text-gray-700 list-disc pl-8">
                          {item.highlights.map((h, idx) => (
                            <li key={idx}>{bisaya ? h.ceb : h.en}</li>
                          ))}
                        </ul>
                      </details>
                    )}

                    <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to={item.to}
                          className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors"
                        >
                          {mappedLoc?.hasDetourOverlay && (
                            <Route className="w-4 h-4" aria-hidden="true" />
                          )}
                          {bisaya ? item.ctaCeb : item.ctaEn}
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                        {mappedLoc && (
                          <button
                            type="button"
                            onClick={() => handleShowOnMap(item.id)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-primary-50/70 hover:bg-primary-100 text-primary-800 px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                          >
                            <MapPin
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            {copy('Show on map', 'Tan-awa sa mapa')}
                          </button>
                        )}
                        {item.secondaryTo && item.secondaryEn && (
                          <Link
                            to={item.secondaryTo}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-surface hover:bg-gray-50 text-gray-800 px-3 py-2 text-xs sm:text-sm font-medium transition-colors"
                          >
                            {bisaya
                              ? item.secondaryCeb || item.secondaryEn
                              : item.secondaryEn}
                          </Link>
                        )}
                      </div>

                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-primary-700 hover:underline"
                      >
                        <span>
                          {copy('Source', 'Tinubdan')}: {item.sourceName}
                        </span>
                        <ExternalLink
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                    <ShareUpdate item={item} />
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Submit an advisory / download JSON */}
        <div className="mt-10 rounded-xl border border-primary-200 bg-primary-50/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {copy(
                'Share an official Siquijor advisory or schedule update',
                'Ipaambit ang opisyal nga pahibalo o kausaban sa iskedyul sa Siquijor'
              )}
            </h2>
            <p className="text-sm text-gray-700 mt-1">
              {copy(
                'Spot a new LGU notice, DPWH detour, PROSIELCO interruption, or ferry schedule change? Send the official link or source details so volunteers can verify and post it.',
                'May bag-ong pahibalo sa munisipyo, DPWH detour, brownout sa PROSIELCO, o kausaban sa barko? Ipadala ang opisyal nga tinubdan aron masusi ug ma-post sa mga boluntaryo.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/government/sources/corrections"
              className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 text-sm font-semibold transition-colors"
            >
              {copy('Submit an update', 'Isugyot ang balita')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <a
              href="/data/updates.json"
              className="inline-flex items-center gap-1.5 rounded-md border border-primary-300 bg-surface hover:bg-primary-50 text-primary-800 px-3.5 py-2 text-xs font-semibold transition-colors"
            >
              JSON
            </a>
          </div>
        </div>
      </Section>
    </>
  );
}
