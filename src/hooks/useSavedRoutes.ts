import { useState, useEffect } from 'react';
import { knownRoute, routeUrl, type FerryRoute } from '../lib/ferries';

const key = 'bettersiquijor.routes.v1';
function read(): FerryRoute[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) return saved.filter(knownRoute);
  } catch {
    // Storage can be disabled or cleared.
  }
  return [];
}

export function useSavedRoutes() {
  const [routes, setRoutes] = useState(read);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function refresh() {
      setRoutes(read());
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  function toggle(route: FerryRoute) {
    if (!knownRoute(route)) return;
    const others = routes.filter(r => routeUrl(r) !== routeUrl(route));
    const next = others.length === routes.length ? [route, ...others] : others;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setFailed(false);
      setRoutes(next);
    } catch {
      setFailed(true);
    }
  }
  return { routes, toggle, failed };
}
