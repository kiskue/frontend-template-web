import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { THEMES, type Theme } from '@/constants/themes';
import { browserStorage } from '@/lib/utils/browserStorage';

import { mergePersistedState } from './merge-persisted-state';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  reset: () => void;
}

const persistedThemeSchema = z.object({ theme: z.enum(THEMES) });

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, _get, store) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      reset: () => set(store.getInitialState()),
    }),
    {
      name: STORAGE_KEYS.theme,
      storage: createJSONStorage(() => browserStorage),
      partialize: ({ theme }) => ({ theme }),
      merge: mergePersistedState(persistedThemeSchema),
    },
  ),
);
