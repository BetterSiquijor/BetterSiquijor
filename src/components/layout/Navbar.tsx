import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Globe,
  Menu,
  Phone,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { mainNavigation } from '../../data/navigation';
import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';
import { LANGUAGES } from '../../i18n/languages';
import ErrorBoundary from '../ErrorBoundary';
import ChristmasLightsTrim, {
  HangingStringLights,
} from '../seasonal/ChristmasLightsTrim';

const QuickSearchModal = lazy(() => import('../QuickSearchModal'));

export default function Navbar() {
  const { label, copy } = useLanguage();
  const { i18n } = useTranslation();
  const { showThemeToggle, isChristmas, toggleChristmasTheme } =
    useSeasonalTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [submenu, setSubmenu] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);

  function closeMenu() {
    setMobileOpen(false);
    setSubmenu('');
  }

  function openSearch() {
    closeMenu();
    setSearchOpen(true);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (event.key === 'Escape') {
        if (submenu) {
          nav.current
            ?.querySelector<HTMLButtonElement>(
              '[aria-expanded="true"][data-submenu]'
            )
            ?.focus();
          setSubmenu('');
        } else if (mobileOpen) {
          closeMenu();
          menuButton.current?.focus();
        }
        return;
      }
      const shortcut =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable || target.matches('input, textarea, select'));
      if (shortcut || (event.key === '/' && !typing && !searchOpen)) {
        event.preventDefault();
        closeMenu();
        setSearchOpen(!searchOpen);
      }
    }
    function closeOutside(event: Event) {
      if (event.target instanceof Node && !nav.current?.contains(event.target))
        closeMenu();
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [mobileOpen, submenu, searchOpen]);

  return (
    <>
      <div className="border-b border-gray-200 bg-gray-50 text-xs text-gray-700">
        <div className="container mx-auto flex min-h-9 items-center justify-between gap-3 px-4 py-1">
          <p>
            <span className="hidden sm:inline">
              {copy(
                'Independent, volunteer-run portal. ',
                'Gidumala sa mga boluntaryo. '
              )}
            </span>
            {copy(
              'Not an official government website.',
              'Dili kini opisyal nga website sa gobyerno.'
            )}
          </p>
          <div className="flex items-center gap-5 shrink-0">
            {showThemeToggle && (
              <button
                type="button"
                aria-pressed={isChristmas}
                onClick={toggleChristmasTheme}
                className="flex items-center gap-1"
              >
                <Sparkles className="size-4" aria-hidden="true" /> Pasko
              </button>
            )}
            <Link className="hidden md:inline hover:underline" to="/about">
              {label('About')}
            </Link>
            <Link
              className="hidden md:inline hover:underline"
              to="/government/departments/office-directory"
            >
              {label('Office contacts')}
            </Link>
            <label className="flex items-center gap-1 font-semibold text-primary-700">
              <Globe className="size-3.5" aria-hidden="true" />
              <select
                aria-label={copy('Display language', 'Pinulongan')}
                value={i18n.resolvedLanguage}
                onChange={event => i18n.changeLanguage(event.target.value)}
                className="cursor-pointer bg-transparent py-1.5"
              >
                {Object.entries(LANGUAGES).map(([code, lang]) => (
                  <option key={code} value={code}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
      <nav
        ref={nav}
        aria-label={copy('Main navigation', 'Pangunang menu')}
        className="sticky top-0 z-50 bg-white shadow-sm"
      >
        <div className="container mx-auto flex items-center justify-between gap-2 px-4 py-3">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-1.5 sm:gap-2.5"
          >
            <img
              src={
                isChristmas
                  ? '/better-siquijor-christmas.svg'
                  : '/better-siquijor.svg'
              }
              alt=""
              width={42}
              height={42}
              className="size-8 sm:size-10"
            />
            <span className="font-bold tracking-tight text-gray-900 text-base sm:text-xl">
              {import.meta.env.VITE_GOVERNMENT_NAME || 'BetterSiquijor'}
            </span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-2 xl:order-last">
            <button
              type="button"
              ref={searchButton}
              onClick={openSearch}
              aria-label={label('Search')}
              className="flex size-10 items-center justify-center gap-2 rounded-lg text-gray-800 hover:bg-gray-100 sm:w-auto sm:px-3 xl:border xl:border-gray-200"
            >
              <Search aria-hidden="true" className="size-5 sm:size-4" />
              <span className="hidden sm:inline text-sm font-medium">
                {label('Search')}
              </span>
              <kbd
                aria-hidden="true"
                className="hidden 2xl:inline rounded border border-gray-200 px-1 text-xs text-gray-700"
              >
                Ctrl K
              </kbd>
            </button>
            <Link
              to="/hotlines"
              aria-label={label('Emergency hotlines')}
              onClick={closeMenu}
              className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg bg-red-50 px-2 sm:px-4 text-sm font-semibold text-red-800 hover:bg-red-100"
            >
              <Phone className="size-4" aria-hidden="true" />
              <span className="hidden min-[390px]:inline whitespace-nowrap">
                {label('Hotlines')}
              </span>
            </Link>
            <button
              type="button"
              ref={menuButton}
              aria-label={
                mobileOpen
                  ? copy('Close main menu', 'Isira ang menu')
                  : copy('Open main menu', 'Ablihi ang menu')
              }
              onClick={() => (mobileOpen ? closeMenu() : setMobileOpen(true))}
              aria-expanded={mobileOpen}
              aria-controls="navigation-links"
              className="flex size-10 items-center justify-center rounded-lg hover:bg-gray-100 xl:hidden"
            >
              {mobileOpen ? (
                <X aria-hidden="true" />
              ) : (
                <Menu aria-hidden="true" />
              )}
            </button>
          </div>
          <div
            id="navigation-links"
            className={`${mobileOpen ? 'block' : 'hidden'} absolute inset-x-0 top-full z-50 max-h-[75dvh] overflow-y-auto bg-white px-4 pb-3 shadow-lg xl:static xl:flex xl:max-h-none xl:items-center xl:gap-2 xl:overflow-visible xl:p-0 xl:shadow-none`}
          >
            {mainNavigation.map(item => {
              const expanded = submenu === item.href;
              const id = 'links-' + item.href.slice(1);
              return (
                <div
                  key={item.href}
                  className="relative"
                  onBlur={event => {
                    if (
                      expanded &&
                      !event.currentTarget.contains(event.relatedTarget)
                    )
                      setSubmenu('');
                  }}
                >
                  <div className="flex items-center">
                    <NavLink
                      to={item.href}
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        `flex-1 px-3 py-3 text-sm font-semibold hover:text-primary-600 ${isActive ? 'text-primary-700 underline underline-offset-8' : 'text-gray-800'}`
                      }
                    >
                      {label(item.label)}
                    </NavLink>
                    {item.children && (
                      <button
                        type="button"
                        data-submenu
                        aria-controls={id}
                        aria-expanded={expanded}
                        aria-label={
                          copy('Show links for ', 'Mga link sa ') +
                          label(item.label)
                        }
                        onClick={() => setSubmenu(expanded ? '' : item.href)}
                        className="-ml-2 rounded-md p-3 text-gray-700 hover:bg-primary-50 xl:px-1"
                      >
                        <ChevronDown
                          className={`size-4 ${expanded ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>
                  {item.children && (
                    <div
                      id={id}
                      hidden={!expanded}
                      className="bg-gray-50 p-2 xl:absolute xl:left-0 xl:top-full xl:w-64 xl:rounded-lg xl:border xl:border-gray-200 xl:bg-white xl:shadow-xl"
                    >
                      {item.children.map(child => (
                        <Link
                          key={child.href}
                          to={child.href}
                          onClick={closeMenu}
                          className="block rounded-md px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-primary-50 hover:text-primary-700"
                        >
                          {label(child.label)}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <div className="grid border-t border-gray-200 pt-1 xl:hidden">
              {[
                ['Emergency hotlines', '/hotlines'],
                ['Barangays', '/barangays'],
                ['Office contacts', '/government/departments/office-directory'],
                ['About', '/about'],
                ['Sitemap', '/sitemap'],
              ].map(([name, href]) => (
                <Link
                  key={href}
                  to={href}
                  onClick={closeMenu}
                  className="px-3 py-3 text-sm font-medium text-gray-800 hover:bg-primary-50"
                >
                  {label(name)}
                </Link>
              ))}
            </div>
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
            <QuickSearchModal
              onClose={() => {
                setSearchOpen(false);
                searchButton.current?.focus();
              }}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  );
}
