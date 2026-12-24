import { useEffect, useSyncExternalStore } from 'react';
import {
  SHOW_CHRISTMAS_THEME_TOGGLE,
  applyChristmasThemeToDom,
  getChristmasThemeActive,
  isChristmasSeasonAvailable,
  setChristmasThemePreference,
  subscribeChristmasTheme,
  toggleChristmasThemePreference,
} from '../lib/seasonalTheme';

export function useSeasonalTheme() {
  const isChristmas = useSyncExternalStore(
    subscribeChristmasTheme,
    getChristmasThemeActive,
    () => isChristmasSeasonAvailable()
  );

  const isSeasonAvailable = isChristmasSeasonAvailable();
  const showThemeToggle = isSeasonAvailable && SHOW_CHRISTMAS_THEME_TOGGLE;

  useEffect(() => {
    applyChristmasThemeToDom(isChristmas);
  }, [isChristmas]);

  return {
    isSeasonAvailable,
    showThemeToggle,
    isChristmas,
    toggleChristmasTheme: toggleChristmasThemePreference,
    setChristmasTheme: setChristmasThemePreference,
  };
}
