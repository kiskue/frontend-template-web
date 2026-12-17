import { useShallow } from 'zustand/react/shallow';

import { usePreferencesStore } from '@/stores/preferences.store';

/**
 * Returns all preferences and the function that changes them. The selector builds a new object each
 * time; useShallow compares its values, so this does not render for changes it does not use.
 */
export function usePreferences() {
  return usePreferencesStore(
    useShallow(({ dateFormat, pageSize, tableDensity, updatePreferences }) => ({
      dateFormat,
      pageSize,
      tableDensity,
      updatePreferences,
    })),
  );
}
