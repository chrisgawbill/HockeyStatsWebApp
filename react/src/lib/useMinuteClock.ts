import { useEffect, useState } from 'react';

const MINUTE_MS = 60_000;

/**
 * The current time in ms, updated at the top of every minute by a local
 * timer (never a network request) while `isRunning`. Stopped, it keeps the
 * last value.
 */
export function useMinuteClock(isRunning: boolean): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isRunning) return;
    const delay = MINUTE_MS - (Date.now() % MINUTE_MS);
    const timeoutId = window.setTimeout(() => setNow(Date.now()), delay);
    return () => window.clearTimeout(timeoutId);
  }, [isRunning, now]);

  return now;
}
