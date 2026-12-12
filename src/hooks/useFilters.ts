import { useSearchParams } from 'react-router';
export function useFilters() {
  const [params, setParams] = useSearchParams();
  function set(key: string, value: string, clear: string[] = []) {
    const next = new URLSearchParams(params);
    clear.forEach(k => next.delete(k));
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  return {
    get: (key: string) => params.get(key) || '',
    set,
    reset: () => setParams({}, { replace: true }),
  };
}
