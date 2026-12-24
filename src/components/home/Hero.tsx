import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';
import ParolLantern from '../seasonal/ParolLantern';
import IslandScenery from './IslandScenery';

export default function Hero() {
  const { copy, label } = useLanguage();
  const { isChristmas } = useSeasonalTheme();
  const navigate = useNavigate();

  return (
    <div className="relative overflow-hidden bg-linear-to-r from-primary-800 via-primary-700 to-primary-500 text-white">
      <IslandScenery />
      {isChristmas && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 right-3 flex items-start sm:right-8 lg:right-[32%]"
        >
          <ParolLantern
            cordHeight={18}
            className="w-14 sm:w-20 lg:w-16 pasko-parol-sway"
          />
          <ParolLantern
            cordHeight={52}
            className="hidden sm:block w-14 pasko-parol-sway-delayed"
          />
        </div>
      )}
      <div className="container relative mx-auto px-4 py-9 sm:py-12 lg:py-14">
        <div className="max-w-2xl lg:max-w-[52%]">
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-200">
            {isChristmas
              ? 'Maayong Pasko'
              : copy('Siquijor Province', 'Probinsya sa Siquijor')}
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
        </div>
      </div>
    </div>
  );
}
