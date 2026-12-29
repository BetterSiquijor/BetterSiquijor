import { Link, useNavigate } from 'react-router';
import { ArrowRight, Compass, Database, Search } from 'lucide-react';
import catalog from '../../../data/derived/data-catalog.json';
import { useLanguage } from '../../hooks/useLanguage';
import IslandScenery from './IslandScenery';

export default function Hero() {
  const { copy, label } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="relative overflow-hidden bg-linear-to-r from-primary-800 via-primary-700 to-primary-500 text-white">
      <IslandScenery />
      <div className="container relative mx-auto px-4 py-9 sm:py-12 lg:py-14">
        <div className="max-w-2xl lg:max-w-[52%]">
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-200">
            {copy('Siquijor Province', 'Probinsya sa Siquijor')}
          </p>
          <h1 className="mt-3 text-[1.65rem] font-bold tracking-tight min-[390px]:text-3xl sm:text-4xl xl:text-5xl">
            {copy('Your guide to Siquijor', 'Imong giya sa Siquijor')}
          </h1>
          <p className="mt-3 text-base text-primary-50 sm:text-lg">
            {copy(
              'Find local services, public records and island updates.',
              'Pangita og serbisyo, publikong rekord ug mga balita sa isla.'
            )}
          </p>
          <form
            role="search"
            className="mt-6 flex items-center gap-2 rounded-xl bg-white p-1.5 pl-4 shadow-md focus-within:ring-2 focus-within:ring-amber-300"
            onSubmit={event => {
              event.preventDefault();
              const query = String(
                new FormData(event.currentTarget).get('q')
              ).trim();
              navigate(
                query ? '/search?q=' + encodeURIComponent(query) : '/search'
              );
            }}
          >
            <Search
              aria-hidden="true"
              className="hidden size-5 shrink-0 text-gray-700 sm:block"
            />
            <input
              type="search"
              id="hero-search"
              name="q"
              maxLength={120}
              aria-label={copy(
                'Search BetterSiquijor',
                'Pangita sa BetterSiquijor'
              )}
              placeholder={copy('Try “ferry” or “Lazi”', '“Barko” o “Lazi”')}
              className="min-w-0 flex-1 py-2.5 text-gray-900 placeholder:text-gray-700 focus:outline-none"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-primary-600 px-4 py-3 text-sm font-bold text-white hover:bg-primary-700 sm:px-6"
            >
              {label('Search')}
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              to="/data"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25 sm:text-sm"
            >
              <Database
                aria-hidden="true"
                className="size-4 shrink-0 text-amber-200"
              />
              <span>
                {copy(
                  `Open Data: ${catalog.metadata.datasetCount} datasets · ${catalog.metadata.downloadFileCount} files`,
                  `Open Data: ${catalog.metadata.datasetCount} ka dataset · ${catalog.metadata.downloadFileCount} ka file`
                )}
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-amber-200"
              />
            </Link>
            <a
              href="#know-siquijor"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 sm:text-sm"
            >
              <Compass
                aria-hidden="true"
                className="size-4 shrink-0 text-amber-200"
              />
              <span>{copy('Know Siquijor', 'Ilha ang Siquijor')}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
