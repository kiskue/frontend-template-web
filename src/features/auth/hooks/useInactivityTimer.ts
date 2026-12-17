import { useEffect, useEffectEvent, useState } from 'react';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { browserStorage } from '@/lib/utils/browserStorage';

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const WARNING_MS = 2 * MINUTE_MS;
const ACTIVITY_EVENTS = ['keydown', 'pointerdown', 'wheel'] as const;

/** Without access to the storage, every tab counts for itself. */
let lastActivityInThisTab = 0;

function saveActivity(): void {
  lastActivityInThisTab = Date.now();
  browserStorage.setItem(STORAGE_KEYS.lastActivity, String(lastActivityInThisTab));
}

/** The last time that someone used the app, in any of its tabs. */
function getLastActivity(): number {
  return Math.max(lastActivityInThisTab, Number(browserStorage.getItem(STORAGE_KEYS.lastActivity)));
}

interface InactivityTimerOptions {
  limitMs: number;
  onTimeout: () => void;
}

/**
 * Measures how long nobody has used the app, and says when it is time for a warning. It compares
 * times and does not count down, because timers slow down in the background and stop in standby.
 */
export function useInactivityTimer({ limitMs, onTimeout }: InactivityTimerOptions) {
  const [isWarning, setWarning] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const handleTimeout = useEffectEvent(onTimeout);

  useEffect(() => {
    const warningMs = Math.min(WARNING_MS, limitMs / 2);
    const listeners = new AbortController();
    let timer = setTimeout(check, 0);

    function stop() {
      clearTimeout(timer);
      listeners.abort();
    }

    function check() {
      clearTimeout(timer);
      const remaining = getLastActivity() + limitMs - Date.now();
      if (remaining <= 0) {
        stop();
        handleTimeout();
        return;
      }

      const isTimeForWarning = remaining <= warningMs;
      setWarning(isTimeForWarning);
      if (isTimeForWarning) setRemainingMs(remaining);
      timer = setTimeout(
        check,
        isTimeForWarning ? SECOND_MS : Math.min(remaining - warningMs, MINUTE_MS),
      );
    }

    function handleActivity() {
      const idleMs = Date.now() - getLastActivity();

      // During the warning, only its button counts. And after standby, the first click can be faster
      // than the timer. It must not bring back a session that is over.
      if (idleMs >= limitMs - warningMs) check();
      else if (idleMs >= SECOND_MS) saveActivity();
    }

    saveActivity();
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, handleActivity, {
        capture: true,
        passive: true,
        signal: listeners.signal,
      });
    }
    document.addEventListener('visibilitychange', check, { signal: listeners.signal });

    return stop;
  }, [limitMs]);

  return {
    isWarning,
    remainingMs,
    stayActive: () => {
      saveActivity();
      setWarning(false);
    },
  };
}
