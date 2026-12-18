import { useEffect, useState } from 'react';

export function useCountdown(expiresAtIso) {
  const getRemaining = () => {
    if (!expiresAtIso) return 0;
    const target = new Date(expiresAtIso).getTime();
    if (Number.isNaN(target)) return 0;
    return Math.max(0, target - Date.now());
  };

  const [remainingMs, setRemainingMs] = useState(getRemaining);

  useEffect(() => {
    setRemainingMs(getRemaining());
    if (!expiresAtIso) return;

    const timer = setInterval(() => {
      const next = getRemaining();
      setRemainingMs(next);
      if (next <= 0) {
        clearInterval(timer);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [expiresAtIso]);

  return {
    remainingMs,
    isExpired: Boolean(expiresAtIso) && remainingMs <= 0,
  };
}
