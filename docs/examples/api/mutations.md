# Mutations

## Problem

Saving is easy. Afterwards, everything on screen that shows the old value is wrong: the list, the details, the number on the dashboard.

## Incorrect implementation

```tsx incorrect
async function handleSave(user: NewUser) {
  const response = await fetch('/api/users', { method: 'POST', body: JSON.stringify(user) });
  const newUser = await response.json();

  setUsers([...users, newUser]);
  setTotal(total + 1);
  toast.success('Saved!');
}
```

What goes wrong:

- The success message appears even when the server has refused.
- The new user is at the end of the list, although the list is sorted by name.
- Other pages still show the old data.
- The list and the total can disagree.

## Recommended implementation

A mutation says what it sends, and which data is out of date afterwards:

```ts
// src/features/users/hooks/useCreateUser.ts
export function useCreateUser() {
  return useMutation({
    mutationFn: createUser,
    onSuccess: (user, _newUser, _onMutateResult, { client }) => {
      client.setQueryData(userKeys.detail(user.id), user);
      // The new user can appear on any page of any list, so every list has to ask the server again.
      return client.invalidateQueries({ queryKey: userKeys.lists });
    },
  });
}
```

## Explanation

- **Refresh, do not guess.** Only the server knows where the new user belongs in a sorted and filtered list. `invalidateQueries` asks it again.
- **Only what is affected.** `userKeys.lists` refreshes lists. The details of other users stay valid.
- **Use the answer.** It already contains the new record, so the page with the details needs no second request.
- **`return` the promise.** The mutation stays pending until the list is fresh. The dialog then closes, and the new user is there.

There are two ways to show a change:

|  | Wait for the server | Show it at once (optimistic) |
| --- | --- | --- |
| Good for | forms, creating, deleting | switches, likes, choosing a role |
| Because | the server can refuse what someone typed | it almost always works and is easy to undo |
| If it fails | the form shows the reason | the old value comes back, with a message |
| Example | `src/features/users/hooks/useUpdateUser.ts` | `src/features/users/hooks/useChangeUserRole.ts` |

## When to use

For every request that changes something on the server. Put the hook into `hooks/` of the feature, and leave messages that only concern one dialog to the component that opens it.

## When not to use

- To load data, even when the API uses POST for a search. Loading belongs in a query.
- Do not change the cache by hand when a new request would do. Every manual change is a second copy of a rule that the server already has.

## Working TypeScript example

Employees count products in a warehouse and press "+" and "-" quickly. Waiting for the server after each press would slow them down, so this change is optimistic.

```ts
// src/features/products/api/stock.api.ts
import { apiClient } from '@/lib/api/client';

import { productSchema } from '../schemas/product.schema';
import type { Product } from '../types/product.types';

export interface StockChange {
  productId: string;
  /** Positive for a delivery, negative for a sale. */
  amount: number;
}

/** Sends the difference and not the total. Two changes at the same time then both count. */
export function changeStock({ productId, amount }: StockChange): Promise<Product> {
  return apiClient.post(`/products/${encodeURIComponent(productId)}/stock-changes`, {
    body: { amount },
    schema: productSchema,
  });
}
```

```ts
// src/features/products/hooks/useChangeStock.ts
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getErrorMessage } from '@/lib/api/errors';

import { productKeys, productsQueryOptions } from '../api/products.queries';
import { changeStock, type StockChange } from '../api/stock.api';
import type { Product } from '../types/product.types';

const CHANGE_STOCK_KEY = ['products', 'change-stock'];

function applyChange(products: Product[] | undefined, { productId, amount }: StockChange) {
  return products?.map((product) =>
    product.id === productId ? { ...product, stock: product.stock + amount } : product,
  );
}

export function useChangeStock() {
  return useMutation({
    mutationKey: CHANGE_STOCK_KEY,
    mutationFn: changeStock,
    // Quick clicks are sent one after the other, in the right order.
    scope: { id: 'change-stock' },
    onMutate: async (change, { client }) => {
      // A request that is still running would bring back the old number.
      await client.cancelQueries({ queryKey: productKeys.lists });
      client.setQueryData(productsQueryOptions.queryKey, (products) =>
        applyChange(products, change),
      );
    },
    onError: (error, { productId, amount }, _onMutateResult, { client }) => {
      // Takes back this one change. Others that are still on their way keep their effect.
      client.setQueryData(productsQueryOptions.queryKey, (products) =>
        applyChange(products, { productId, amount: -amount }),
      );
      toast.error('The stock was not changed', { description: getErrorMessage(error) });
    },
    onSettled: (_product, _error, _change, _onMutateResult, { client }) => {
      // Only the last of several quick changes refreshes the list. The others would show old numbers.
      if (client.isMutating({ mutationKey: CHANGE_STOCK_KEY }) > 1) return;

      return client.invalidateQueries({ queryKey: productKeys.lists });
    },
  });
}
```
