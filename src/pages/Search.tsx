import { useClock } from '../hooks/useClock';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Search as SearchIcon } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import SEO from '../components/SEO';
import {
  MUNICIPALITIES,
  runPortalSearch,
  type SearchEntryType,
} from '../lib/searchIndex';

const TYPE_FILTERS: { id: string; label: string }[] = [
  { id: '', label: 'All' },
  { id: 'tools', label: 'Tools & Records' },
  { id: 'services', label: 'Services' },
  { id: 'government', label: 'Government' },
  { id: 'hotlines', label: 'Hotlines' },
  { id: 'facilities', label: 'Facilities' },
  { id: 'offices', label: 'Offices' },
  { id: 'schools', label: 'Schools' },
  { id: 'barangays', label: 'Barangays' },
  { id: 'pages', label: 'Pages & updates' },
];

const PAGE_SIZE = 15;

const TYPE_BADGE: Record<SearchEntryType, string> = {
  tools: 'Community tool',
  services: 'Service',
  government: 'Government',
  pages: 'Project information',
  facilities: 'Facility',
  offices: 'Office',
  schools: 'School',
  barangays: 'Barangay',
  hotlines: 'Emergency hotline',
};

export default function Search() {
  const now = useClock();
  const { copy, label, bisaya } = useLanguage();
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') || '').slice(0, 120);
  const typeFilter = params.get('type') || '';
  const municipality = params.get('municipality') || '';

  const words = useMemo(
    () => query.toLowerCase().trim().split(/\s+/).filter(Boolean),
    [query]
  );

  const limit =
    Math.max(1, Math.floor(Number(params.get('show')) || 1)) * PAGE_SIZE;

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== 'show') next.delete('show');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const results = useMemo(
    () => runPortalSearch({ now, query, typeFilter, municipality, bisaya }),
    [query, typeFilter, municipality, bisaya, now]
  );

  return (
    <main className="guide-page container mx-auto">
      <div className="max-w-4xl">
        <SEO
          title={label('Search')}
          description={copy(
            'Search Siquijor services, community tools, ferries, ordinances, scholarships, emergency hotlines, offices, facilities, schools, and barangays.',
            'Pangita og mga serbisyo, himan sa komunidad, barko, ordinansa, scholarship, hotline, opisina, pasilidad, eskwelahan, ug barangay sa Siquijor.'
          )}
        />
        <Breadcrumbs className="mb-5" />
        <h1>{label('Search')}</h1>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] my-5">
          <div className="relative">
            <SearchIcon
              className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500"
              aria-hidden="true"
            />
            <label htmlFor="portal-search" className="sr-only">
              {copy(
                'Search services, hotlines, ferries, offices, schools, and barangays',
                'Pangita og serbisyo, hotline, barko, opisina, eskwelahan ug barangay'
              )}
            </label>
            <input
              id="portal-search"
              type="search"
              value={query}
              onChange={e => update('q', e.target.value)}
              maxLength={120}
              placeholder={copy(
                'Search BetterSiquijor',
                'Pangita sa BetterSiquijor'
              )}
              className="w-full pl-10 pr-4 py-3 bg-surface border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div>
            <label htmlFor="search-municipality" className="sr-only">
              {copy('Filter by municipality', 'Pili og lungsod')}
            </label>
            <select
              id="search-municipality"
              value={municipality}
              onChange={e => update('municipality', e.target.value)}
              className="w-full sm:w-56 px-3 py-3 border border-gray-300 rounded-lg bg-surface text-base"
            >
              <option value="">
                {copy('All municipalities', 'Tanang lungsod')}
              </option>
              {MUNICIPALITIES.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category filter pills */}
        <div
          className="flex flex-wrap gap-2 mb-6"
          role="group"
          aria-label={copy(
            'Filter results by category',
            'Sal-a ang resulta sumala sa matang'
          )}
        >
          {TYPE_FILTERS.map(f => (
            <button
              key={f.id || 'all'}
              type="button"
              onClick={() => update('type', f.id)}
              aria-pressed={typeFilter === f.id}
              className={`px-3 py-1.5 text-sm font-medium border transition-colors ${
                typeFilter === f.id
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-surface text-primary-700 border-gray-300 hover:bg-primary-50'
              }`}
            >
              {f.id === 'pages'
                ? copy('Pages & updates', 'Mga panid ug balita')
                : label(f.label)}
            </button>
          ))}
          {query || typeFilter || municipality ? (
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className="text-xs text-primary-700 underline px-2 py-1.5"
            >
              {copy('Clear all', 'Hawani')}
            </button>
          ) : null}
        </div>

        <p className="text-sm text-gray-700 mb-4" role="status">
          {words.length || typeFilter || municipality
            ? bisaya
              ? results.length + ' ka resulta'
              : `${results.length} result${results.length === 1 ? '' : 's'}${query ? ` for “${query}”` : ''}${municipality ? ` in ${municipality}` : ''}`
            : bisaya
              ? 'Pangita og serbisyo o pili og kategorya. Mahimo usab ang mga pulong nga “ospital”, “bagyo” o “barko”.'
              : 'Type a name or choose a category. You can also search in Bisaya using words like “ospital”, “bagyo”, or “barko”.'}
        </p>

        {results.length > 0 ? (
          <div className="divide-y divide-gray-200 border-t border-gray-200">
            {results.slice(0, limit).map(hit => (
              <Link key={hit.id} to={hit.url} className="block group">
                <div className="py-5 hover:bg-primary-50 transition-colors">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="text-xs font-bold text-primary-700">
                      {hit.id.startsWith('update:')
                        ? label('Updates')
                        : label(TYPE_BADGE[hit.type])}
                    </span>
                    {hit.municipality && (
                      <span className="text-xs text-gray-600">
                        {hit.municipality}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-gray-900 group-hover:text-primary-700 group-hover:underline">
                    {hit.title}
                  </h2>
                  <p className="text-sm text-gray-700 mt-1 line-clamp-2">
                    {hit.description}
                  </p>
                </div>
              </Link>
            ))}
            {results.length > limit && (
              <div className="py-5">
                <button
                  type="button"
                  className="rounded-lg bg-primary-600 px-5 py-3 text-sm font-bold text-white hover:bg-primary-700"
                  onClick={() => update('show', String(limit / PAGE_SIZE + 1))}
                >
                  {copy('Show more results', 'Dugang resulta')} (
                  {results.length - limit} {copy('remaining', 'pa')})
                </button>
              </div>
            )}
          </div>
        ) : words.length > 0 || typeFilter || municipality ? (
          <div className="text-center py-12 text-gray-700">
            {copy(
              'No matching pages yet. Try a municipality name or another term.',
              'Walay nagtugmang panid. Sulayi ang ngalan sa lungsod o laing pulong.'
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}
