import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ChevronDown, Globe, Menu, Phone, Search, X } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { mainNavigation } from '../../data/navigation';
import { useLanguage } from '../../hooks/useLanguage';
import { LANGUAGES } from '../../i18n/languages';
import Brand from './Brand';
import ThemeToggle from './ThemeToggle';
import ErrorBoundary from '../ErrorBoundary';

const QuickSearchModal = lazy(() => import('../QuickSearchModal'));

export default function Navbar() {
  const { label, copy } = useLanguage();
  const { i18n } = useTranslation();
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
      <nav
        ref={nav}
        aria-label={copy('Main navigation', 'Pangunang menu')}
        className="sticky top-0 z-[1100] border-b border-black/8 bg-surface text-primary-900"
      >
        <div className="container mx-auto flex h-[var(--bar-height)] items-center justify-between gap-2">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex shrink-0 items-center"
          >
            <Brand />
          </Link>
          <div className="nav-tools flex items-center gap-0 sm:gap-1 min-[1200px]:order-last min-[1340px]:gap-2">
            <button
              type="button"
              ref={searchButton}
              onClick={openSearch}
              aria-label={label('Search')}
              title={label('Search') + ' (Ctrl + K)'}
              className="grid size-10 place-items-center rounded-full hover:bg-primary-50"
            >
              <Search aria-hidden="true" className="size-5" />
            </button>
            <ThemeToggle />
            <label className="relative hidden has-[:focus-visible]:outline-2 min-h-10 cursor-pointer items-center gap-1.5 px-1 text-sm font-semibold hover:text-primary-600 sm:flex">
              <Globe className="size-[1.1rem]" aria-hidden="true" />
              <span className="hidden min-[1240px]:inline">
                {LANGUAGES[i18n.resolvedLanguage as keyof typeof LANGUAGES]}
              </span>
              <span className="uppercase min-[1240px]:hidden">
                {i18n.resolvedLanguage}
              </span>
              <ChevronDown className="size-3.5" aria-hidden="true" />
              <select
                aria-label={copy('Display language', 'Pinulongan')}
                value={i18n.resolvedLanguage}
                onChange={event => i18n.changeLanguage(event.target.value)}
                className="absolute inset-0 w-full opacity-0"
              >
                {Object.entries(LANGUAGES).map(([code, lang]) => (
                  <option key={code} value={code}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
            <Link
              to="/hotlines"
              aria-label={label('Emergency hotlines')}
              onClick={closeMenu}
              className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg bg-red-50 px-2 text-sm font-bold text-red-800 hover:bg-red-100 sm:ml-1 sm:px-4"
            >
              <Phone className="size-4" aria-hidden="true" />
              <span className="hidden min-[452px]:inline whitespace-nowrap">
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
              className="grid size-10 place-items-center rounded-lg hover:bg-primary-50 min-[1200px]:hidden"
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
            className={`${mobileOpen ? 'block' : 'hidden'} absolute inset-x-0 top-full max-h-[calc(100dvh-var(--bar-height))] overflow-y-auto overscroll-contain border-t border-gray-200 bg-surface px-[var(--gutter)] pb-5 shadow-xl min-[1200px]:static min-[1200px]:flex min-[1200px]:max-h-none min-[1200px]:items-center min-[1200px]:gap-4 min-[1200px]:overflow-visible min-[1200px]:border-none min-[1200px]:p-0 min-[1200px]:shadow-none min-[1340px]:gap-6`}
          >
            <div className="flex items-center justify-between border-b border-gray-200 py-2 text-sm sm:hidden">
              <Globe aria-hidden="true" className="size-4" />
              <div className="flex gap-1">
                {Object.entries(LANGUAGES).map(([code, lang]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => i18n.changeLanguage(code)}
                    aria-pressed={code === i18n.resolvedLanguage}
                    className="rounded-md px-3 py-2 font-semibold aria-pressed:bg-primary-100"
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
            {mainNavigation.map(item => {
              const expanded = submenu === item.href;
              const id = 'links-' + item.href.slice(1);
              return (
                <div
                  key={item.href}
                  className={`relative border-b border-gray-200 last:border-0 min-[1200px]:border-0 ${item.href === '/' && i18n.resolvedLanguage === 'ceb' ? 'min-[1200px]:hidden min-[1420px]:block' : ''}`}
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
                        `relative flex-1 whitespace-nowrap py-3.5 text-sm min-[1340px]:text-[.94rem] font-semibold hover:text-primary-600 ${isActive ? 'text-primary-600 after:absolute after:inset-x-0 after:bottom-1 after:h-[3px] after:rounded-full after:bg-primary-600 max-[1199px]:after:hidden' : 'text-gray-900'}`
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
                        className="rounded-md p-3 text-gray-700 hover:bg-primary-50 min-[1200px]:pl-1 min-[1200px]:pr-0"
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
                      className="bg-primary-50 p-2 min-[1200px]:absolute min-[1200px]:-left-4 min-[1200px]:top-full min-[1200px]:max-h-[70vh] min-[1200px]:w-64 min-[1200px]:overflow-y-auto min-[1200px]:rounded-xl min-[1200px]:border min-[1200px]:border-gray-200 min-[1200px]:bg-surface min-[1200px]:shadow-xl"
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
            <div className="grid border-t border-gray-200 pt-1 min-[1200px]:hidden">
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
                  className="py-3 text-sm font-medium text-gray-800 hover:bg-primary-50"
                >
                  {label(name)}
                </Link>
              ))}
            </div>
          </div>
        </div>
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
