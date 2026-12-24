/**
 * Temporary Christmas / Pasko seasonal theme controller for BetterSiquijor.
 *
 * To retire the temporary theme early, set `SEASONAL_CHRISTMAS_ENABLED` to
 * `false`. Otherwise, the theme automatically activates from December 1 through
 * January 6 (Three Kings / Epiphany) and retires cleanly on January 7.
 */

export const SEASONAL_CHRISTMAS_ENABLED = true;

/**
 * Set to `true` to display the visitor theme toggle in the Navbar and Holiday
 * Guide card. While `false`, the toggle UI is hidden and the seasonal theme
 * stays active throughout the Christmas window.
 */
export const SHOW_CHRISTMAS_THEME_TOGGLE = false;

const STORAGE_KEY = 'bettersiquijor.holidayTheme.pasko';
const DEFAULT_THEME_COLOR = '#0066eb';
const CHRISTMAS_THEME_COLOR = '#0a4d32';

type UserPreference = 'on' | 'off' | null;

const listeners = new Set<() => void>();

/**
 * Returns true during the Philippine Christmas window (Dec 1 – Jan 6).
 */
export function isWithinChristmasSeason(now: Date = new Date()): boolean {
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const day = now.getDate();
  return month === 11 || (month === 0 && day <= 6);
}

export function isChristmasSeasonAvailable(now: Date = new Date()): boolean {
  return SEASONAL_CHRISTMAS_ENABLED && isWithinChristmasSeason(now);
}

function readUserPreference(): UserPreference {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'on' || raw === 'off') return raw;
    return null;
  } catch {
    return null;
  }
}

export function getChristmasThemeActive(): boolean {
  if (!isChristmasSeasonAvailable()) return false;
  if (!SHOW_CHRISTMAS_THEME_TOGGLE) return true;
  const pref = readUserPreference();
  return pref !== 'off';
}

export function applyChristmasThemeToDom(active: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (active) {
    root.dataset.holidayTheme = 'christmas';
  } else {
    delete root.dataset.holidayTheme;
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      active ? CHRISTMAS_THEME_COLOR : DEFAULT_THEME_COLOR
    );
  }

  const favicon = document.querySelector('link[rel="icon"]');
  if (favicon) {
    favicon.setAttribute(
      'href',
      active ? '/better-siquijor-christmas.svg' : '/better-siquijor.svg'
    );
  }
}

export function setChristmasThemePreference(active: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, active ? 'on' : 'off');
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
  }
  applyChristmasThemeToDom(active && isChristmasSeasonAvailable());
  listeners.forEach(listener => listener());
}

export function toggleChristmasThemePreference(): void {
  setChristmasThemePreference(!getChristmasThemeActive());
}

export function subscribeChristmasTheme(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      applyChristmasThemeToDom(getChristmasThemeActive());
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}
