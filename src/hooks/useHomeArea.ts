import { municipalities } from '../../data/records/census.json';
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
    const town = municipalities.find(m => m.name === parsed?.municipality);
    if (!town) return null;
    const barangay = town.barangays.find(b => b.psgc === parsed.barangayPsgc);
    return {
      municipality: town.name,
      barangayPsgc: barangay?.psgc || '',
      barangayName: barangay?.name || '',
    };
  } catch {
    return null;
  }
}

export function useHomeArea() {
  const [storageError, setStorageError] = useState(false);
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
      setStorageError(true);
      return false;
    }
    setStorageError(false);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  }, []);

  const clearHomeArea = useCallback(() => {
    setHomeArea(null);
  }, [setHomeArea]);

  return { homeArea, setHomeArea, clearHomeArea, storageError };
}
