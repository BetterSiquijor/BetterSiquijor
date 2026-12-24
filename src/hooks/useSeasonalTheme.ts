import { useEffect, useSyncExternalStore } from 'react';
import {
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

  useEffect(() => {
    applyChristmasThemeToDom(isChristmas);
  }, [isChristmas]);

  return {
    isSeasonAvailable,
    isChristmas,
    toggleChristmasTheme: toggleChristmasThemePreference,
    setChristmasTheme: setChristmasThemePreference,
  };
}
