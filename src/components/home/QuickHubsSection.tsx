import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useLanguage } from '../../hooks/useLanguage';

// Hand-drawn shortcuts using the island logo’s blue and gold.
const shortcuts = [
  {
    title: 'Government',
    to: '/government',
    art: (
      <>
        <path d="M7 22 28 9l21 13Z" fill="#ffb900" />
        <path d="M10 22h36v5H10Z" fill="#e6f0fd" />
        <path d="M13 27v16M23 27v16M33 27v16M43 27v16" strokeWidth="3.2" />
        <path d="M10 43h36v5H10Z" fill="#99c2f7" />
        <path d="M5 48h46" />
        <circle cx="28" cy="17" r="2.2" fill="#00295e" stroke="none" />
      </>
    ),
  },
  {
    title: 'Ferries',
    to: '/services/tourism/ferries',
    art: (
      <>
        <path d="M28 5v7m-6 0V7h12v5" fill="#ffb900" />
        <path d="M12 30l3-17h26l3 17" fill="#fff9df" />
        <path d="M12 13h32" strokeWidth="3.5" />
        <path
          d="M17 23l1-6h6v6zm11-6h10l1 6H28z"
          fill="#99c2f7"
          strokeWidth="1.8"
        />
        <path d="M14 44L7 31l21-6 21 6-7 13" fill="#66a3f3" />
        <path d="M28 26v18M9 35l19-5 19 5" />
        <path
          d="M5 43q6 6 12 0 5 6 11 0 6 6 11 0 6 6 12 0M12 50q5 3 10 0 6 3 12 0 5 3 10 0"
          fill="none"
        />
      </>
    ),
  },
  {
    title: 'Brownouts',
    to: '/services/citizen-services/brownouts',
    art: (
      <>
        <path d="M30 4 10 31h15l-2 21 23-30H30L38 4z" fill="#ffc400" />
        <path
          d="M7 13l5 4m-8 5h4m36 16 5 5m-8 1 1 5"
          stroke="#f7a133"
          strokeWidth="3"
        />
      </>
    ),
  },
  {
    title: 'Barangays',
    to: '/barangays',
    art: (
      <>
        <path d="M35 45V28h15v17M33 28l10-9 10 9Z" fill="#ffd566" />
        <path d="M20 8V3l10 2-10 4v4" fill="#ffc400" />
        <path d="M7 46V26l13-11 14 11v20Z" fill="#fff8e6" />
        <path d="M3 26l17-15 18 15-3 3-15-12L6 29Z" fill="#ffb900" />
        <path d="M16 46V34h8v12M42 34v3M20 25v3" fill="#66a3f3" />
        <path d="M4 47h48M14 51h12" />
        <path
          d="M6 45q-6 0-2-6 6-6 8 6M38 45q-5-8 4-6 5-9 10 0 3 6-3 6Z"
          fill="#66a3f3"
        />
      </>
    ),
  },
  {
    title: 'Hospitals',
    to: '/services/health/hospitals',
    art: (
      <>
        <path d="M6 47V20h44v27Z" fill="#99c2f7" />
        <path d="M16 47V8h24v39Z" fill="#ffffff" />
        <path d="M14 8h28M3 47h50m-42-20v2m0 6v2m34-10v2m0 6v2" />
        <path
          fill="#e55942"
          stroke="none"
          d="M25 13h6v5h5v6h-5v5h-6v-5h-5v-6h5Z"
        />
        <path fill="#66a3f3" d="M23 47V36h10v11Z" />
      </>
    ),
  },
  {
    title: 'Schools',
    to: '/services/education/find-school',
    art: (
      <>
        <path d="M11 24v14q17 13 34 0V24" fill="#3385ef" />
        <path d="M2 21 28 9l26 12-26 12Z" fill="#99c2f7" />
        <path d="M28 21l20 5v11" fill="none" />
        <path d="M45 46l1-9q2-4 4 0l1 9Z" fill="#ffc400" />
        <ellipse
          cx="28"
          cy="21"
          rx="3.2"
          ry="2.2"
          fill="#ffc400"
          strokeWidth="1.75"
        />
      </>
    ),
  },
  {
    title: 'Island Map',
    to: '/map',
    art: (
      <>
        <path d="m5 15 15-6 16 6 15-6v33l-15 6-16-6-15 6Z" fill="#99c2f7" />
        <path d="M20 9v33l16 6V15Z" fill="#fff1b7" />
        <path
          d="M10 34q5-11 13-5t20 6"
          fill="none"
          strokeDasharray="2 4"
          strokeWidth="2"
        />
        <path
          d="M46 17q0 7-11 18-11-11-11-18a11 11 0 0 1 22 0Z"
          fill="#ffc400"
        />
        <circle cx="35" cy="17" r="4" fill="#fff8da" strokeWidth="2" />
      </>
    ),
  },
  {
    title: 'Hazards',
    to: '/hazards',
    art: (
      <>
        <path d="M25 8q3-5 6 0l21 36q2 4-3 4H7q-5 0-3-4Z" fill="#ffb900" />
        <path d="M28 20v13" strokeWidth="5" />
        <circle cx="28" cy="40" r="2.7" fill="#00295e" stroke="none" />
      </>
    ),
  },
];

export default function QuickHubsSection() {
  const { label, copy } = useLanguage();
  return (
    <nav
      aria-labelledby="shortcuts-heading"
      className="container mx-auto pt-7 pb-9 sm:pt-9 sm:pb-12"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="shortcuts-heading">
          {copy('Quick access', 'Mga dali nga link')}
        </h2>
        <div className="flex flex-wrap items-center gap-x-5">
          <Link className="home-action" to="/data">
            {label('Open Data')}{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link className="home-action" to="/services">
            {copy('All services', 'Tanang serbisyo')}{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-2 min-[370px]:grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-8">
        {shortcuts.map(({ to, title, art }) => (
          <Link key={to} to={to} className="shortcut">
            <svg
              aria-hidden="true"
              viewBox="0 0 56 56"
              fill="none"
              stroke="#00295e"
              strokeWidth="2.7"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              {art}
            </svg>
            {label(title)}
          </Link>
        ))}
      </div>
    </nav>
  );
}
