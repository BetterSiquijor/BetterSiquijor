import { useCallback, useEffect, useState } from 'react';

export interface HomeArea {
  municipality: string;
  barangayPsgc: string;
  barangayName: string;
}

const STORAGE_KEY = 'bettersiquijor.homeArea.v1';
const CHANGE_EVENT = 'bettersiquijor:homeAreaChange';

function readStoredArea(): HomeArea | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HomeArea>;
    if (typeof parsed.municipality === 'string' && parsed.municipality) {
      return {
        municipality: parsed.municipality,
        barangayPsgc:
          typeof parsed.barangayPsgc === 'string' ? parsed.barangayPsgc : '',
        barangayName:
          typeof parsed.barangayName === 'string' ? parsed.barangayName : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function useHomeArea() {
  const [homeArea, setHomeAreaState] = useState<HomeArea | null>(() =>
    typeof window !== 'undefined' ? readStoredArea() : null
  );

  useEffect(() => {
    function sync() {
      setHomeAreaState(readStoredArea());
    }
    window.addEventListener('storage', sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  const setHomeArea = useCallback((next: HomeArea | null) => {
    try {
      if (next && next.municipality) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or private-browsing errors.
    }
    setHomeAreaState(next && next.municipality ? next : null);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const clearHomeArea = useCallback(() => {
    setHomeArea(null);
  }, [setHomeArea]);

  return { homeArea, setHomeArea, clearHomeArea };
}
