import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { browserStorage } from '@/lib/utils/browserStorage';

import { mergePersistedState } from './merge-persisted-state';

interface UiState {
  isSidebarCollapsed: boolean;
  isMobileNavigationOpen: boolean;
  setSidebarCollapsed: (isCollapsed: boolean) => void;
  setMobileNavigationOpen: (isOpen: boolean) => void;
  reset: () => void;
}

const persistedUiSchema = z.object({ isSidebarCollapsed: z.boolean() });

export const useUiStore = create<UiState>()(
  persist(
    (set, _get, store) => ({
      isSidebarCollapsed: false,
      isMobileNavigationOpen: false,
      setSidebarCollapsed: (isSidebarCollapsed) => set({ isSidebarCollapsed }),
      setMobileNavigationOpen: (isMobileNavigationOpen) => set({ isMobileNavigationOpen }),
      reset: () => set(store.getInitialState()),
    }),
    {
      name: STORAGE_KEYS.ui,
      storage: createJSONStorage(() => browserStorage),
      // An open drawer must not reappear after a reload, so only the sidebar width is saved.
      partialize: ({ isSidebarCollapsed }) => ({ isSidebarCollapsed }),
      merge: mergePersistedState(persistedUiSchema),
    },
  ),
);
