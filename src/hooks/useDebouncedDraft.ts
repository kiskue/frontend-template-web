import { useEffect, useEffectEvent, useState } from 'react';

interface DebouncedDraftOptions {
  /** The committed value, usually from the URL. */
  value: string;
  onCommit: (value: string) => void;
  delayMs?: number;
}

/**
 * Keeps what someone types separate from the value it leads to. The draft follows every keystroke;
 * `onCommit` runs after a pause. When the value changes elsewhere, the draft follows it.
 */
export function useDebouncedDraft({ value, onCommit, delayMs = 300 }: DebouncedDraftOptions) {
  const [draft, setDraft] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const [committedValue, setCommittedValue] = useState(value);

  if (value !== previousValue) {
    setPreviousValue(value);

    // Our own commit comes back as a new value. Adopting it would erase what was typed since.
    if (value !== committedValue) {
      setCommittedValue(value);
      setDraft(value);
    }
  }

  const commit = useEffectEvent((nextValue: string) => {
    setCommittedValue(nextValue);
    onCommit(nextValue);
  });

  useEffect(() => {
    const nextValue = draft.trim();
    if (nextValue === committedValue) return;

    const timer = setTimeout(() => commit(nextValue), delayMs);

    return () => clearTimeout(timer);
  }, [draft, committedValue, delayMs]);

  return [draft, setDraft] as const;
}
