import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { formatIsoDate } from '../../lib/updates';
import { useClock } from '../../hooks/useClock';
import './home.css';

const Suggestions = lazy(() => import('./Suggestions'));

function IslandDate() {
  const { bisaya } = useLanguage();
  const now = new Date(useClock());
  const timeZone = 'Asia/Manila';
  const localDate = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const date = bisaya
    ? [
        'Domingo',
        'Lunes',
        'Martes',
        'Miyerkules',
        'Huwebes',
        'Biyernes',
        'Sabado',
      ][localDate.getUTCDay()] +
      ', ' +
      formatIsoDate(localDate.toISOString().slice(0, 10), true)
    : now.toLocaleDateString('en-US', { dateStyle: 'full', timeZone });
  return (
    <time
      dateTime={now.toISOString()}
      className="inline-flex items-center gap-2 text-[.82rem] font-semibold text-gray-700 sm:text-sm"
    >
      {date}
      <span
        className="mx-1 size-[3px] rounded-full bg-gray-500"
        aria-hidden="true"
      />
      {now.toLocaleTimeString('en-PH', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone,
      })}
    </time>
  );
}

export default function Hero() {
  const { copy, label } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const term = query.trim();
  const searchUrl = term ? '/search?q=' + encodeURIComponent(term) : '/search';

  return (
    <div className="coast">
      <picture>
        <source media="(max-width: 700px)" srcSet="/siquijor-beach-900.webp" />
        <img
          alt=""
          className="coast-photo"
          src="/siquijor-beach-1800.webp"
          fetchPriority="high"
          width="1800"
          height="1200"
        />
      </picture>
      <div className="container relative mx-auto">
        <div className="welcome">
          <IslandDate />
          <h1 lang="ceb" className="title">
            Maayong adlaw!
            <svg viewBox="0 0 42 44" fill="#f7b800" aria-hidden="true">
              <path d="M3 21Q5 4 9 3C15 0 12 9 6 22Q3 25 3 21ZM14 26Q28 9 31 12Q35 15 16 29Q12 31 14 26ZM20 37Q39 31 39 36Q40 40 20 40Q16 39 20 37Z" />
            </svg>
          </h1>
          <p className="welcome-intro">
            {copy(
              'Your local guide to government, public records, services, and life in Siquijor.',
              'Imong giya sa gobyerno, publikong rekord, serbisyo ug kinabuhi sa Siquijor.'
            )}
          </p>
          <form
            className="island-search"
            role="search"
            onSubmit={event => {
              event.preventDefault();
              navigate(searchUrl);
            }}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setOpen(false);
            }}
            onKeyDown={event => {
              const field = event.currentTarget.querySelector('input');
              if (event.key === 'Escape' && open) {
                event.preventDefault();
                field?.focus();
                setOpen(false);
              }
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                if (!field) return;
                const targets = [
                  field,
                  ...event.currentTarget.querySelectorAll('a'),
                ];
                const i = targets.findIndex(el => el === event.target);
                if (i < 0 || targets.length === 1) return;
                event.preventDefault();
                targets[
                  (i + (event.key === 'ArrowUp' ? -1 : 1) + targets.length) %
                    targets.length
                ].focus();
              }
            }}
          >
            <Search
              aria-hidden="true"
              className="size-[1.35rem] shrink-0 text-gray-600"
            />
            {!query && (
              <span
                aria-hidden="true"
                className="compact-hint pointer-events-none absolute left-11 max-w-[calc(100%-9rem)] truncate text-gray-600"
              >
                {copy('Search Siquijor', 'Pangita sa isla')}
              </span>
            )}
            <input
              id="hero-search"
              name="q"
              type="search"
              autoComplete="off"
              maxLength={120}
              value={query}
              onChange={event => {
                setQuery(event.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              aria-label={copy(
                'Search BetterSiquijor',
                'Pangita sa BetterSiquijor'
              )}
              placeholder={copy(
                'Search government, services, places…',
                'Pangita og gobyerno, serbisyo, lugar…'
              )}
              className="min-w-0 flex-1 py-2.5 text-base placeholder:text-[var(--hint,#586677)] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-primary-600 px-4 py-3 text-sm font-bold text-white hover:bg-primary-800 sm:px-7 sm:text-base"
            >
              {label('Search')}
            </button>
            {open && term.length > 1 && (
              <Suspense fallback={null}>
                <Suggestions query={term} searchUrl={searchUrl} />
              </Suspense>
            )}
          </form>
          <div className="popular">
            <span>{copy('Popular', 'Kasagaran')}</span>
            <Link to="/government">{label('Government')}</Link>
            <Link to="/audits">{copy('COA Audits', 'Audit sa COA')}</Link>
            <Link to="/projects">{copy('DPWH Projects', 'DPWH')}</Link>
            <Link to="/zonal-values">
              {copy('Zonal Values', 'Zonal Value')}
            </Link>
            <Link to="/services/tourism/ferries">
              {copy('Ferry schedules', 'Iskedyul sa barko')}
            </Link>
            <Link to="/services/citizen-services/brownouts">
              {label('Brownouts')}
            </Link>
            <Link to="/government/departments/office-directory">
              {label('Office contacts')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
