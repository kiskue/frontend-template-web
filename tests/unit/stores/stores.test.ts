import { beforeEach, describe, expect, it, vi } from 'vitest';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { followOtherTabs, resetStores } from '@/stores/all-stores';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useThemeStore } from '@/stores/theme.store';
import { useUiStore } from '@/stores/ui.store';

function getSavedState(key: string): unknown {
  const savedState = JSON.parse(localStorage.getItem(key) ?? 'null') as { state: unknown } | null;

  return savedState?.state;
}

function saveState(key: string, state: unknown) {
  localStorage.setItem(key, JSON.stringify({ state, version: 0 }));
}

describe('the preferences store', () => {
  it('changes one preference, keeps the others and saves them', () => {
    usePreferencesStore.getState().updatePreferences({ pageSize: 50 });

    expect(usePreferencesStore.getState()).toMatchObject({ pageSize: 50, dateFormat: 'medium' });
    expect(getSavedState(STORAGE_KEYS.preferences)).toEqual({
      dateFormat: 'medium',
      pageSize: 50,
      tableDensity: 'comfortable',
    });
  });

  it('starts with what was saved', async () => {
    saveState(STORAGE_KEYS.preferences, {
      dateFormat: 'iso',
      pageSize: 20,
      tableDensity: 'compact',
    });

    await usePreferencesStore.persist.rehydrate();

    expect(usePreferencesStore.getState()).toMatchObject({ dateFormat: 'iso', pageSize: 20 });
  });

  it('ignores saved values that it does not know', async () => {
    saveState(STORAGE_KEYS.preferences, {
      dateFormat: 'iso',
      pageSize: 9999,
      tableDensity: 'compact',
    });

    await usePreferencesStore.persist.rehydrate();

    expect(usePreferencesStore.getState()).toMatchObject({ dateFormat: 'medium', pageSize: 10 });
  });

  it('still changes when the browser cannot save anything', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });

    expect(() => usePreferencesStore.getState().updatePreferences({ pageSize: 50 })).not.toThrow();
    expect(usePreferencesStore.getState().pageSize).toBe(50);

    setItem.mockRestore();
  });
});

describe('the interface store', () => {
  it('saves the width of the sidebar, but not the open drawer', () => {
    useUiStore.getState().setSidebarCollapsed(true);
    useUiStore.getState().setMobileNavigationOpen(true);

    expect(getSavedState(STORAGE_KEYS.ui)).toEqual({ isSidebarCollapsed: true });
  });
});

describe('followOtherTabs', () => {
  it('takes over what another tab saved, so that this tab cannot bring old values back', () => {
    followOtherTabs();
    saveState(STORAGE_KEYS.preferences, {
      dateFormat: 'iso',
      pageSize: 50,
      tableDensity: 'comfortable',
    });
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.preferences }));

    usePreferencesStore.getState().updatePreferences({ tableDensity: 'compact' });

    expect(getSavedState(STORAGE_KEYS.preferences)).toEqual({
      dateFormat: 'iso',
      pageSize: 50,
      tableDensity: 'compact',
    });
  });
});

describe('resetStores', () => {
  beforeEach(() => {
    useThemeStore.getState().setTheme('dark');
    usePreferencesStore.getState().updatePreferences({ tableDensity: 'compact' });
    useUiStore.getState().setSidebarCollapsed(true);
  });

  it('returns every store to its defaults, saved values included', () => {
    resetStores();

    expect(useThemeStore.getState().theme).toBe('system');
    expect(usePreferencesStore.getState().tableDensity).toBe('comfortable');
    expect(useUiStore.getState().isSidebarCollapsed).toBe(false);
    expect(getSavedState(STORAGE_KEYS.theme)).toEqual({ theme: 'system' });
  });
});
