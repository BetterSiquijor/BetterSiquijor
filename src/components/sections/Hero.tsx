import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Search, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Heading } from '../ui/Heading';
import { Text } from '../ui/Text';
import ParolLantern from '../seasonal/ParolLantern';

const quickLinks = [
  { label: 'Latest updates', to: '/updates' },
  { label: 'Emergency hotlines', to: '/hotlines' },
  { label: 'Barangay hub', to: '/barangays' },
  { label: 'Ports & airport', to: '/gateways' },
  { label: 'Find a school', to: '/services/education/find-school' },
  { label: 'Hospitals', to: '/services/health/hospitals' },
  {
    label: 'Flights & transit',
    to: '/services/tourism/airport-and-regional-transit',
  },
];

export default function Hero() {
  const { label, copy } = useLanguage();
  const { isChristmas } = useSeasonalTheme();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  }

  return (
    <div
      className={
        isChristmas
          ? 'relative overflow-hidden text-white py-12 md:py-20 bg-[linear-gradient(125deg,#042417_0%,#0b4a32_46%,#135a3d_70%,#5c1720_100%)]'
          : 'bg-gradient-to-r from-primary-600 to-primary-700 text-white py-12 md:py-20'
      }
    >
      {isChristmas && (
        <>
          {/* Warm ambient Capiz lantern & firefly glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(252,211,77,0.22),transparent_42%),radial-gradient(circle_at_18%_85%,rgba(16,185,129,0.16),transparent_45%)]"
          />

          {/* Siquijor firefly & starlight sparkles */}
          <svg
            aria-hidden="true"
            className="no-print pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1440 420"
            preserveAspectRatio="xMidYMid slice"
          >
            <g className="pasko-twinkle" fill="#FDE68A">
              <circle cx="130" cy="68" r="2" fillOpacity="0.65" />
              <circle cx="340" cy="46" r="1.6" fillOpacity="0.5" />
              <circle cx="620" cy="84" r="2.2" fillOpacity="0.7" />
              <circle cx="885" cy="52" r="1.8" fillOpacity="0.55" />
              <circle cx="1295" cy="96" r="2.2" fillOpacity="0.65" />
              <path
                d="M520 44 l2 5.5 5.5 2 -5.5 2 -2 5.5 -2 -5.5 -5.5 -2 5.5 -2z"
                fillOpacity="0.72"
              />
            </g>
            <g className="pasko-twinkle-delayed" fill="#FEF3C7">
              <circle cx="240" cy="332" r="1.8" fillOpacity="0.45" />
              <circle cx="495" cy="310" r="2.1" fillOpacity="0.55" />
              <circle cx="760" cy="148" r="1.7" fillOpacity="0.5" />
              <circle cx="1145" cy="328" r="2" fillOpacity="0.5" />
              <path
                d="M715 48 l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6z"
                fill="#FCD34D"
                fillOpacity="0.65"
              />
            </g>
          </svg>

          {/* Suspended traditional Filipino Capiz Parol lanterns */}
          <div
            aria-hidden="true"
            className="no-print pointer-events-none absolute -top-2 right-3 sm:right-8 lg:right-[47%] xl:right-[48%] flex items-start gap-3 opacity-90"
          >
            <ParolLantern
              cordHeight={14}
              className="w-20 sm:w-24 md:w-28 h-auto pasko-parol-sway drop-shadow-[0_6px_18px_rgba(251,191,36,0.28)]"
            />
            <ParolLantern
              cordHeight={34}
              className="hidden sm:block w-14 md:w-16 h-auto pasko-parol-sway-delayed opacity-85 drop-shadow-[0_4px_14px_rgba(251,191,36,0.22)]"
            />
          </div>
        </>
      )}

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="animate-fade-in">
            {isChristmas ? (
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#fde68a] mb-2 flex items-center gap-1.5">
                <Sparkles
                  className="h-3.5 w-3.5 text-[#fcd34d] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {copy(
                    'Maayong Pasko · Welcome to',
                    'Maayong Pasko · Maayong pag-abot sa'
                  )}
                </span>
              </p>
            ) : (
              <Text transform="uppercase">
                {copy('Welcome to', 'Maayong pag-abot sa')}
              </Text>
            )}
            <Heading>
              {import.meta.env.VITE_GOVERNMENT_NAME || 'BetterSiquijor'}
            </Heading>
            <Text className="text-primary-50">{t('hero.subtitle')}</Text>
            {isChristmas && (
              <p className="text-xs sm:text-sm text-[#fef3c7]/90 mt-3 max-w-lg leading-relaxed">
                {copy(
                  'Warm Christmas greetings across all six municipalities and 134 barangays of Siquijor — travel safely on our roads and seas this holiday season.',
                  'Malipayong Pasko sa unom ka lungsod ug 134 ka barangay sa Siquijor — amping sa pagbiyahe sa atong mga dalan ug dagat karong kapaskohan.'
                )}
              </p>
            )}
          </div>
          <div
            className={
              isChristmas
                ? 'bg-white/12 backdrop-blur-sm border border-[#fde68a]/30 shadow-xl rounded-xl p-5 md:p-6'
                : 'bg-white/10 backdrop-blur-xs border border-white/20 rounded-lg p-5 md:p-6'
            }
          >
            <form onSubmit={handleSubmit} role="search">
              <label
                htmlFor="hero-search"
                className="block text-sm font-medium text-white mb-2"
              >
                {copy(
                  'Search services, hotlines, schools, barangays, or transit',
                  'Pangita og serbisyo, hotline, eskwelahan, barangay o biyahe'
                )}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-grow">
                  <Search
                    className="h-4 w-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    type="search"
                    value={query}
                    maxLength={120}
                    onChange={e => setQuery(e.target.value)}
                    placeholder={copy(
                      'e.g. brownout, hospital, Lazi, ferry, airport',
                      'Pananglitan, brownout, ospital, Lazi, barko'
                    )}
                    className="w-full rounded-md bg-white text-gray-900 placeholder:text-gray-500 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white"
                  />
                </div>
                <button
                  type="submit"
                  className={
                    isChristmas
                      ? 'bg-[#991b22] hover:bg-[#7f161c] text-white font-semibold text-sm px-5 py-2.5 rounded-md transition-colors cursor-pointer shrink-0 ring-1 ring-[#fcd34d]/40'
                      : 'bg-primary-900 hover:bg-primary-800 text-white font-medium text-sm px-5 py-2.5 rounded-md transition-colors cursor-pointer shrink-0'
                  }
                >
                  {label('Search')}
                </button>
              </div>
            </form>
            <div className="flex flex-wrap gap-2 mt-4">
              {isChristmas && (
                <Link
                  to="/services/citizen-services/public-holidays-2026"
                  className="text-xs font-semibold bg-[#fcd34d] hover:bg-[#fde68a] text-[#451a03] px-3 py-1.5 rounded-full transition-colors inline-flex items-center gap-1"
                >
                  <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    {copy('Dec 24–31 holidays', 'Mga holiday sa Disyembre')}
                  </span>
                </Link>
              )}
              {quickLinks.map(item => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="text-xs font-medium bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-full transition-colors"
                >
                  {label(item.label)}
                </Link>
              ))}
              <a
                href="https://budget.bettersiquijor.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-full transition-colors"
              >
                {copy('National budget', 'Nasodnong badyet')} ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
