import { useEffect, useState } from 'react';

export function useClock() {
  const [now, updateTime] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    function tick() {
      window.clearTimeout(timer);
      const current = Date.now();
      updateTime(current);
      timer = window.setTimeout(tick, 60000 - (current % 60000));
    }
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}
