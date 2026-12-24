import React, { lazy, Suspense, useEffect, useState } from 'react';
import { X, Menu, ChevronDown, Globe, Search, Sparkles } from 'lucide-react';
import { mainNavigation } from '../../data/navigation';
import type { LanguageType } from '../../types/index';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';
import { LANGUAGES } from '../../i18n/languages';
import ErrorBoundary from '../ErrorBoundary';
import ChristmasLightsTrim, {
  HangingStringLights,
} from '../seasonal/ChristmasLightsTrim';

const QuickSearchModal = lazy(() => import('../QuickSearchModal'));

const isMeilisearchEnabled = true;
const hasMultipleLanguages = Object.keys(LANGUAGES).length > 1;

const Navbar: React.FC = () => {
  const { label, copy } = useLanguage();
  const { isSeasonAvailable, isChristmas, toggleChristmasTheme } =
    useSeasonalTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const { t, i18n } = useTranslation('common');

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      } else if (
        e.key === '/' &&
        !searchOpen &&
        !(
          document.activeElement instanceof HTMLInputElement ||
          document.activeElement instanceof HTMLTextAreaElement ||
          document.activeElement instanceof HTMLSelectElement ||
          (document.activeElement as HTMLElement | null)?.isContentEditable
        )
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
    if (isOpen) {
      setActiveMenu(null);
    }
  };

  const closeMenu = () => {
    setIsOpen(false);
    setActiveMenu(null);
  };

  const toggleSubmenu = (menuLabel: string) => {
    setActiveMenu(activeMenu === menuLabel ? null : menuLabel);
  };

  const changeLanguage = (newLanguage: LanguageType) => {
    i18n.changeLanguage(newLanguage);
  };

  const navKey = (rawLabel: string) =>
    `navbar.${rawLabel.replace(/\s+/g, '').toLowerCase()}`;

  return (
    <>
      <nav className="bg-white shadow-sm sticky top-0 z-50 relative">
        {/* Top bar with seasonal theme toggle, language switcher, and links */}
        <div
          className={
            isChristmas
              ? 'border-b border-primary-100 bg-[#fafdfb]'
              : 'border-b border-gray-200'
          }
        >
          <div className="container mx-auto px-4 flex justify-between items-center gap-3 min-h-10 py-1.5">
            <div>
              {isSeasonAvailable && (
                <button
                  id="holiday-theme-toggle"
                  type="button"
                  onClick={toggleChristmasTheme}
                  aria-pressed={isChristmas}
                  title={
                    isChristmas
                      ? copy(
                          'Switch back to standard BetterSiquijor blue theme',
                          'Ibalik sa kasagarang asul nga tema'
                        )
                      : copy(
                          'Turn on temporary Pasko Christmas theme',
                          'I-aktibo ang tema sa Pasko'
                        )
                  }
                  className={
                    isChristmas
                      ? 'inline-flex items-center gap-1.5 rounded-full bg-[#991b22] text-white px-2.5 py-0.5 text-xs font-semibold hover:bg-[#7f161c] transition-colors cursor-pointer shadow-2xs'
                      : 'inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white text-gray-700 px-2.5 py-0.5 text-xs font-medium hover:border-primary-500 hover:text-primary-700 transition-colors cursor-pointer'
                  }
                >
                  <Sparkles
                    className={
                      isChristmas
                        ? 'h-3 w-3 text-[#fcd34d] shrink-0'
                        : 'h-3 w-3 text-amber-500 shrink-0'
                    }
                    aria-hidden="true"
                  />
                  <span>
                    {isChristmas
                      ? copy('Pasko Theme: On', 'Tema sa Pasko: On')
                      : copy('Pasko Theme: Off', 'Tema sa Pasko: Off')}
                  </span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
              <a
                href="https://bettergov.ph/join-us"
                className="hidden sm:inline text-xs text-primary-600 hover:text-primary-700 font-semibold transition-colors whitespace-nowrap"
                target="_blank"
                rel="noopener noreferrer"
              >
                🚀 {copy('Join Us', 'Apil kanamo')}
              </a>
              <Link
                to="/verify"
                className="text-xs text-gray-800 hover:text-primary-600 transition-colors whitespace-nowrap"
              >
                {copy('Help Verify Data', 'Tabang sa datos')}
              </Link>
              <a
                href="https://www.gov.ph"
                className="text-xs text-gray-800 hover:text-primary-600 transition-colors whitespace-nowrap"
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy('Official Gov.ph', 'Opisyal nga Gov.ph')}
              </a>

              <Link
                to="/government/departments/office-directory"
                className="text-xs text-gray-800 hover:text-primary-600 transition-colors whitespace-nowrap"
              >
                {copy('Office contacts', 'Kontak sa opisina')}
              </Link>
              {hasMultipleLanguages && (
                <div className="hidden xl:block">
                  <select
                    aria-label={copy('Display language', 'Pinulongan')}
                    value={i18n.resolvedLanguage}
                    onChange={e =>
                      changeLanguage(e.target.value as LanguageType)
                    }
                    className="text-xs border border-gray-300 rounded px-2 py-1 bg-white text-gray-700 hover:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600 focus:border-primary-600"
                  >
                    {Object.entries(LANGUAGES).map(([code, lang]) => (
                      <option key={code} value={code}>
                        {lang.nativeName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main navigation */}
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center gap-4 xl:gap-6 py-4">
            <div className="flex items-center min-w-0">
              <Link to="/" className="flex items-center min-w-0">
                <img
                  src={
                    isChristmas
                      ? '/better-siquijor-christmas.svg'
                      : '/better-siquijor.svg'
                  }
                  alt=""
                  width={48}
                  height={48}
                  className="h-12 w-12 mr-3 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className="text-black font-bold">
                      {import.meta.env.VITE_GOVERNMENT_NAME || 'BetterSiquijor'}
                    </span>
                    {isChristmas && (
                      <span className="inline-flex items-center rounded bg-[#fef3c7] text-[#7c2d12] border border-[#fcd34d] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase leading-none">
                        {copy('Pasko', 'Pasko')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-800 leading-snug xl:max-w-[230px] 2xl:max-w-none">
                    {t('site_description')}
                  </div>
                </div>
              </Link>
            </div>

            {/* Desktop navigation */}
            <div className="hidden xl:flex items-center space-x-4 2xl:space-x-5 pr-2">
              {mainNavigation.map(item => (
                <div key={item.label} className="relative group">
                  <Link
                    to={item.href}
                    className="flex items-center whitespace-nowrap text-sm text-gray-700 hover:text-primary-600 font-medium transition-colors"
                  >
                    {t(navKey(item.label), { defaultValue: item.label })}
                    {item.children && (
                      <ChevronDown
                        aria-hidden="true"
                        className="ml-1 h-4 w-4 shrink-0 text-gray-800 group-hover:text-primary-600 transition-colors"
                      />
                    )}
                  </Link>
                  {item.children && (
                    <div className="absolute left-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 z-50">
                      <div
                        className="py-1"
                        role="menu"
                        aria-orientation="vertical"
                      >
                        {item.children.map(child => (
                          <Link
                            key={child.label}
                            to={child.href}
                            className="text-left block px-4 py-2 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600"
                            role="menuitem"
                          >
                            {label(child.label)}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="hidden xl:flex items-center space-x-4 shrink-0">
              <Link
                to="/about"
                className="flex items-center whitespace-nowrap text-sm text-gray-700 hover:text-primary-600 font-medium transition-colors"
              >
                {label('About')}
              </Link>
              {isMeilisearchEnabled && (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm text-gray-700 hover:border-primary-500 hover:text-primary-700 transition-colors"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label('Search')}</span>
                  <kbd className="whitespace-nowrap text-[11px] font-mono bg-white border border-gray-200 rounded px-1.5 py-0.5 text-gray-500">
                    Ctrl K
                  </kbd>
                </button>
              )}
            </div>

            {/* Mobile search + menu buttons */}
            <div className="xl:hidden flex items-center gap-1">
              {isMeilisearchEnabled && (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label={label('Search')}
                  className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-primary-600 hover:bg-gray-100"
                >
                  <Search className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
              <button
                onClick={toggleMenu}
                aria-expanded={isOpen}
                aria-controls="mobile-navigation"
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-primary-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
              >
                <span className="sr-only">
                  {copy('Open main menu', 'Ablihi ang menu')}
                </span>
                {isOpen ? (
                  <X className="block h-6 w-6" aria-hidden="true" />
                ) : (
                  <Menu className="block h-6 w-6" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          id="mobile-navigation"
          className={`xl:hidden max-h-[65vh] overflow-y-auto ${isOpen ? 'block' : 'hidden'}`}
        >
          <div className="container mx-auto px-2 pt-2 pb-4 space-y-1 border-t border-gray-200 bg-white">
            {mainNavigation.map(item => (
              <div key={item.label}>
                {item.children ? (
                  <button
                    onClick={() => toggleSubmenu(item.label)}
                    aria-expanded={activeMenu === item.label}
                    className="w-full flex justify-between items-center px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-primary-500"
                  >
                    {t(navKey(item.label), { defaultValue: item.label })}
                    {item.children && (
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-5 w-5 transition-transform ${
                          activeMenu === item.label
                            ? 'transform rotate-180'
                            : ''
                        }`}
                      />
                    )}
                  </button>
                ) : (
                  <Link
                    to={item.href}
                    onClick={closeMenu}
                    className="block px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-primary-500"
                  >
                    {t(navKey(item.label), { defaultValue: item.label })}
                  </Link>
                )}
                {item.children && activeMenu === item.label && (
                  <div className="pl-6 py-2 space-y-1 bg-gray-50">
                    {item.children.map(child => (
                      <Link
                        key={child.label}
                        to={child.href}
                        onClick={closeMenu}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-primary-500"
                      >
                        {label(child.label)}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <a
              href="https://bettergov.ph/join-us"
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeMenu}
              className="block px-4 py-2 text-base font-semibold text-primary-600 hover:bg-primary-50 hover:text-primary-700"
            >
              🚀 {copy('Join Us', 'Apil kanamo')}
            </a>
            <Link
              to="/about"
              onClick={closeMenu}
              className="block px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-primary-500"
            >
              {label('About')}
            </Link>
            {isMeilisearchEnabled && (
              <Link
                to="/search"
                onClick={closeMenu}
                className="block px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-primary-500"
              >
                {label('Search')}
              </Link>
            )}
            <Link
              to="/sitemap"
              onClick={closeMenu}
              className="block px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 hover:text-primary-500"
            >
              {label('Sitemap')}
            </Link>
            {hasMultipleLanguages && (
              <div className="px-4 py-3 border-t border-gray-200">
                <div className="flex items-center">
                  <Globe
                    className="h-5 w-5 text-gray-800 mr-2"
                    aria-hidden="true"
                  />
                  <select
                    aria-label={copy('Display language', 'Pinulongan')}
                    value={i18n.resolvedLanguage}
                    onChange={e =>
                      changeLanguage(e.target.value as LanguageType)
                    }
                    className="text-sm border border-gray-300 rounded px-2 py-1 bg-white text-gray-700 hover:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600 focus:border-primary-600"
                  >
                    {Object.entries(LANGUAGES).map(([code, lang]) => (
                      <option key={code} value={code}>
                        {lang.nativeName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
        {isChristmas && (
          <>
            <ChristmasLightsTrim />
            <HangingStringLights />
          </>
        )}
      </nav>
      {searchOpen && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <QuickSearchModal onClose={() => setSearchOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  );
};

export default Navbar;
