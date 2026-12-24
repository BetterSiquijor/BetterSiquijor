import { useState } from 'react';
import { Link } from 'react-router';
import {
  Calendar,
  Phone,
  Ship,
  Newspaper,
  Sparkles,
  X,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';

const BANNER_DISMISS_KEY = 'bettersiquijor.paskoBannerDismissed.2026';

export default function ChristmasHolidayBanner() {
  const { copy } = useLanguage();
  const { isChristmas, showThemeToggle, setChristmasTheme } =
    useSeasonalTheme();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(BANNER_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (!isChristmas || dismissed) return null;

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(BANNER_DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors.
    }
  }

  const holidayShortcuts = [
    {
      to: '/services/citizen-services/public-holidays-2026',
      Icon: Calendar,
      title: copy('Dec 24–31 Holiday Rules', 'Mga Holiday sa Disyembre'),
      meta: copy('Proclamation No. 1006 & pay', 'Proclamation No. 1006'),
    },
    {
      to: '/services/tourism/ferries',
      Icon: Ship,
      title: copy('Ferry & Port Schedules', 'Biyahe sa Barko ug Pantalan'),
      meta: copy('Siquijor, Larena & Lazi ports', 'Siquijor, Larena ug Lazi'),
    },
    {
      to: '/hotlines',
      Icon: Phone,
      title: copy('24/7 Emergency Hotlines', '24/7 Numero sa Emerhensiya'),
      meta: copy('911, DRRMO, hospitals & fire', '911, DRRMO, ospital ug uban'),
    },
    {
      to: '/updates',
      Icon: Newspaper,
      title: copy('Detours & Power Advisories', 'Detour ug mga Pahibalo'),
      meta: copy(
        'Dumanhog Bridge & PROSIELCO',
        'Tulay sa Dumanhog ug kuryente'
      ),
    },
  ];

  return (
    <section
      aria-label={copy(
        'Christmas holiday guide and advisories',
        'Giya ug mga pahibalo sa Pasko'
      )}
      className="no-print bg-white pt-6 pb-2"
    >
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-xl border border-[#e6d5a7] bg-gradient-to-r from-[#fffdf7] via-[#fef9ec] to-[#f1faf5] shadow-xs">
          {/* Tri-color Filipino Pasko accent bar */}
          <div
            aria-hidden="true"
            className="h-1.5 w-full bg-[linear-gradient(90deg,#0e6340_0%,#0e6340_38%,#f59e0b_38%,#f59e0b_64%,#991b22_64%,#991b22_100%)]"
          />

          <div className="p-4 sm:p-5 md:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {/* Compact Capiz Parol medallion */}
                <div
                  aria-hidden="true"
                  className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#991b22] text-[#fcd34d] shadow-2xs ring-2 ring-[#fde68a]"
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#991b22] flex items-center gap-1.5">
                    <Sparkles
                      className="h-3.5 w-3.5 sm:hidden text-[#b45309] shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {copy(
                        'Pasko sa Siquijor 2026 · Holiday Guide',
                        'Pasko sa Siquijor 2026 · Giya sa Kapaskohan'
                      )}
                    </span>
                  </p>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900 mt-0.5">
                    {copy(
                      'Holiday schedules, port travel & 24/7 island contacts',
                      'Iskedyul sa holiday, biyahe sa pantalan ug 24/7 nga kontak'
                    )}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-700 mt-1 max-w-3xl leading-relaxed">
                    {copy(
                      'Dec 24 (Christmas Eve) and Dec 25 (Christmas Day) are nationwide non-working days under Proclamation No. 1006, followed by Rizal Day (Dec 30) and Dec 31. Verify ferry trips, Dumanhog Bridge detours, and emergency numbers before heading out.',
                      'Walay trabaho sa tibuok nasod karong Disyembre 24 (Bisperas sa Pasko) ug Disyembre 25 (Adlaw sa Pasko) ubos sa Proclamation No. 1006, sundan sa Rizal Day (Dis 30) ug Disyembre 31. Susiha ang biyahe sa barko, detour sa Tulay sa Dumanhog, ug hotline sa dili pa mobiyahe.'
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDismiss}
                aria-label={copy(
                  'Dismiss holiday guide card',
                  'Isira ang giya sa Pasko'
                )}
                className="rounded-md p-1.5 text-gray-500 hover:bg-amber-100/60 hover:text-gray-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
              {holidayShortcuts.map(({ to, Icon, title, meta }) => (
                <Link
                  key={to}
                  to={to}
                  className="group flex items-center justify-between gap-3 rounded-lg border border-[#e5dcc4] bg-white/95 px-3.5 py-3 hover:border-primary-500 hover:shadow-xs transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="rounded-md bg-primary-50 text-primary-700 p-2 shrink-0 group-hover:bg-primary-100 transition-colors">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-gray-900 group-hover:text-primary-700 transition-colors truncate">
                        {title}
                      </div>
                      <div className="text-[11px] text-gray-600 truncate">
                        {meta}
                      </div>
                    </div>
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-gray-400 group-hover:text-primary-600 shrink-0 transition-colors"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>

            {showThemeToggle && (
              <div className="mt-3 pt-2.5 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
                <span>
                  {copy(
                    'Temporary seasonal design active through Three Kings (Jan 6).',
                    'Temporaryo nga disenyo sa Pasko hangtod sa Enero 6 (Three Kings).'
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setChristmasTheme(false)}
                  className="font-medium text-primary-700 hover:text-primary-800 hover:underline cursor-pointer"
                >
                  {copy(
                    'Prefer standard blue theme? Switch off',
                    'Gusto sa kasagarang asul nga tema? I-off dinhi'
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
