import { useSyncExternalStore } from 'react';

const MINUTE_MS = 60_000;

function subscribe(onTick: () => void) {
  const timer = setInterval(onTick, MINUTE_MS);

  return () => clearInterval(timer);
}

function getCurrentMinute(): number {
  return Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;
}

/** Returns the current time, rounded to the minute. Components that use it render once a minute. */
export function useNow(): Date {
  return new Date(useSyncExternalStore(subscribe, getCurrentMinute));
}
