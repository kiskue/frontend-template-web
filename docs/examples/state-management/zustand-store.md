# Zustand store

## Problem

Some state belongs to no page: whether the sidebar is narrow, which theme is on. Passing it through every component is tedious. One big store for everything is worse, because every change concerns everyone.

## Incorrect implementation

```ts incorrect
export const useStore = create((set) => ({
  users: [],
  isLoading: false,
  theme: 'light',
  token: localStorage.getItem('token'),
  isSidebarCollapsed: false,
  search: '',
  fetchUsers: async () => {
    set({ isLoading: true });
    const response = await fetch('/api/users');
    set({ users: await response.json(), isLoading: false });
  },
}));

// Renders again when anything in the store changes, even the search text.
const { isSidebarCollapsed } = useStore();
```

Five mistakes in one store: server data that gets old, a search that a link cannot restore, a token that every script can read, no types, and a component that subscribes to everything.

## Recommended implementation

A store has one subject, a type, and actions that say what happens:

```ts
// src/stores/ui.store.ts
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
```

Components select the one value that they need:

```tsx
// src/app/layouts/DashboardLayout.tsx
const isSidebarCollapsed = useUiStore((state) => state.isSidebarCollapsed);
const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);
```

To read several values at once, compare them one by one with `useShallow`:

```ts
// src/features/settings/hooks/usePreferences.ts
return usePreferencesStore(
  useShallow(({ dateFormat, pageSize, tableDensity, updatePreferences }) => ({
    dateFormat,
    pageSize,
    tableDensity,
    updatePreferences,
  })),
);
```

## Explanation

- **Selectors decide when a component renders.** Zustand compares the result of the selector. A new object is never equal to the old one, so a selector that returns one needs `useShallow`.
- **Saving is a decision for each value.** `partialize` names what is saved. Everything else starts fresh.
- **Saving can fail.** Some browsers block `localStorage`, and it can be full. `browserStorage` catches that, so the button still works.
- **Saved values are input from outside.** They can come from an older version, or someone has edited them. `mergePersistedState` checks them with a schema and falls back to the defaults.
- **`reset` makes tests and "Restore defaults" possible.** `resetStores()` calls it for every store in the list of `src/stores/all-stores.ts`. The same list keeps open tabs in step.

## When to use

- Components in distant places need the value, such as a button in the header and the sidebar.
- The value should survive a change of the page, or a reload on the same device.

## When not to use

- The server owns the value: [TanStack Query](tanstack-query.md).
- A link should restore it: [URL state](url-state.md).
- One component and its children need it: `useState`.
- It is a token, a password or personal data: never in a store that is saved.

## Working TypeScript example

People choose up to three products to compare. The list, the page of a product and the comparison all show the choice, so it lives in a store. The store keeps the IDs and not the products, because names and prices belong to the server.

```ts
// src/features/products/stores/comparison.store.ts
import { create } from 'zustand';

const MAX_PRODUCTS = 3;

interface ComparisonState {
  productIds: readonly string[];
  /** Adds the product, or removes it when it is already there. A fourth product is ignored. */
  toggleProduct: (productId: string) => void;
  reset: () => void;
}

function toggleId(productIds: readonly string[], productId: string): readonly string[] {
  if (productIds.includes(productId)) return productIds.filter((id) => id !== productId);

  return productIds.length < MAX_PRODUCTS ? [...productIds, productId] : productIds;
}

/** The products that someone wants to compare. Forgotten after a reload, on purpose. */
export const useComparisonStore = create<ComparisonState>()((set, _get, store) => ({
  productIds: [],
  toggleProduct: (productId) =>
    set(({ productIds }) => ({ productIds: toggleId(productIds, productId) })),
  reset: () => set(store.getInitialState()),
}));
```

```tsx
// src/features/products/components/CompareButton.tsx
import { Button } from '@/components/ui/button';

import { useComparisonStore } from '../stores/comparison.store';
import type { Product } from '../types/product.types';

export function CompareButton({ product }: { product: Product }) {
  // True or false, so this renders only when the answer changes for this product.
  const isCompared = useComparisonStore(({ productIds }) => productIds.includes(product.id));
  const toggleProduct = useComparisonStore((state) => state.toggleProduct);

  return (
    <Button
      variant={isCompared ? 'secondary' : 'outline'}
      aria-pressed={isCompared}
      onClick={() => toggleProduct(product.id)}
    >
      Compare {product.name}
    </Button>
  );
}
```

A store can be tested without a component:

```ts
// tests/unit/features/comparison.store.test.ts
import { afterEach, expect, it } from 'vitest';

import { useComparisonStore } from '@/features/products/stores/comparison.store';

const { toggleProduct, reset } = useComparisonStore.getState();

afterEach(reset);

it('keeps up to three products, and removes one that is chosen again', () => {
  ['lamp', 'desk', 'chair', 'shelf'].forEach(toggleProduct);
  expect(useComparisonStore.getState().productIds).toEqual(['lamp', 'desk', 'chair']);

  toggleProduct('desk');
  expect(useComparisonStore.getState().productIds).toEqual(['lamp', 'chair']);
});
```
