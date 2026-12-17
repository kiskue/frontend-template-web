import { usePreferencesStore } from './preferences.store';
import { useThemeStore } from './theme.store';
import { useUiStore } from './ui.store';

/** The stores that the whole app shares. Add a new one here. */
const stores = [usePreferencesStore, useThemeStore, useUiStore];

/** Returns every store to its defaults, saved values included. */
export function resetStores(): void {
  for (const store of stores) store.getState().reset();
}

/**
 * Takes over what another tab saves. Otherwise, the next change in this tab would save the old
 * values again.
 */
export function followOtherTabs(): void {
  window.addEventListener('storage', ({ key }) => {
    const changedStore = stores.find(({ persist }) => persist.getOptions().name === key);
    void changedStore?.persist.rehydrate();
  });
}
