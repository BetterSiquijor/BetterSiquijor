import { useEffect, useState } from 'react';

export function useClock() {
  const [now, updateTime] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => updateTime(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
