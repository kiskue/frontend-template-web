import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePreferences } from '@/features/settings/hooks/usePreferences';
import { useDateFormatter } from '@/hooks/useDateFormatter';
import { useDebouncedDraft } from '@/hooks/useDebouncedDraft';
import { useNow } from '@/hooks/useNow';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useThemeStore } from '@/stores/theme.store';
import { setMediaQuery } from '@tests/support/media-queries';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useDebouncedDraft', () => {
  function createDraft(initialValue = '') {
    const onCommit = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedDraft({ value, onCommit, delayMs: 300 }),
      { initialProps: { value: initialValue } },
    );

    return {
      onCommit,
      getDraft: () => result.current[0],
      type: (text: string) => {
        act(() => result.current[1](text));
      },
      receive: (value: string) => rerender({ value }),
      wait: (durationMs: number) => {
        act(() => void vi.advanceTimersByTime(durationMs));
      },
    };
  }

  it('reports only the last value after a pause', () => {
    const draft = createDraft();

    draft.type('a');
    draft.wait(200);
    draft.type('ad');
    draft.wait(299);
    expect(draft.onCommit).not.toHaveBeenCalled();

    draft.wait(1);
    expect(draft.onCommit).toHaveBeenCalledExactlyOnceWith('ad');
  });

  it('keeps what was typed while the previous value made its way back', () => {
    const draft = createDraft();
    draft.type('ad');
    draft.wait(300);
    draft.type('ada');

    draft.receive('ad');

    expect(draft.getDraft()).toBe('ada');
  });

  it('follows a value that was changed elsewhere', () => {
    const draft = createDraft('ada');

    draft.receive('');

    expect(draft.getDraft()).toBe('');
  });
});

describe('useResolvedTheme', () => {
  it('follows the device until someone chooses a theme', () => {
    const { result } = renderHook(() => useResolvedTheme());
    expect(result.current).toBe('light');

    act(() => setMediaQuery('(prefers-color-scheme: dark)', true));
    expect(result.current).toBe('dark');

    act(() => useThemeStore.getState().setTheme('light'));
    expect(result.current).toBe('light');
  });
});

describe('useDateFormatter', () => {
  it('uses the format from the settings', () => {
    const { result } = renderHook(() => useDateFormatter());

    act(() => usePreferencesStore.getState().updatePreferences({ dateFormat: 'iso' }));

    expect(result.current('2026-03-01')).toBe('2026-03-01');
  });
});

describe('usePreferences', () => {
  it('renders again only when a preference has changed', () => {
    const onRender = vi.fn();
    const { result } = renderHook(() => {
      onRender();

      return usePreferences();
    });

    act(() => result.current.updatePreferences({ pageSize: 10 }));
    expect(onRender).toHaveBeenCalledOnce();

    act(() => result.current.updatePreferences({ pageSize: 20 }));
    expect(onRender).toHaveBeenCalledTimes(2);
    expect(result.current.pageSize).toBe(20);
  });
});

describe('useNow', () => {
  it('moves on every minute', () => {
    vi.setSystemTime(new Date('2026-03-10T12:00:40Z'));
    const { result } = renderHook(() => useNow());
    expect(result.current.toISOString()).toBe('2026-03-10T12:00:00.000Z');

    act(() => void vi.advanceTimersByTime(60_000));
    expect(result.current.toISOString()).toBe('2026-03-10T12:01:00.000Z');
  });
});
