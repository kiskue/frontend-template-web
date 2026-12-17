import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { browserStorage } from '@/lib/utils/browserStorage';
import { DATE_FORMATS } from '@/lib/utils/formatDate';

import { mergePersistedState } from './merge-persisted-state';

export const PAGE_SIZES = [10, 20, 50] as const;
export const TABLE_DENSITIES = ['comfortable', 'compact'] as const;

const preferencesSchema = z.object({
  dateFormat: z.enum(DATE_FORMATS),
  pageSize: z.literal(PAGE_SIZES),
  tableDensity: z.enum(TABLE_DENSITIES),
});

export type Preferences = z.infer<typeof preferencesSchema>;

interface PreferencesState extends Preferences {
  updatePreferences: (changes: Partial<Preferences>) => void;
  reset: () => void;
}

/** How one person likes to see things. Saved on this device and never sensitive. */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, _get, store) => ({
      dateFormat: 'medium',
      pageSize: 10,
      tableDensity: 'comfortable',
      updatePreferences: (changes) => set(changes),
      reset: () => set(store.getInitialState()),
    }),
    {
      name: STORAGE_KEYS.preferences,
      storage: createJSONStorage(() => browserStorage),
      partialize: ({ dateFormat, pageSize, tableDensity }) => ({
        dateFormat,
        pageSize,
        tableDensity,
      }),
      merge: mergePersistedState(preferencesSchema),
    },
  ),
);
