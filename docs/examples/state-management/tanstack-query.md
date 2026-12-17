# TanStack Query

## Problem

Data from a server is a copy, and copies get old. Every component that loads data on its own has to answer the same questions again: Is it loading? Did it fail? Is it still current? Does another component have it already?

## Incorrect implementation

```tsx incorrect
function UserList({ role }: { role: string }) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    fetch(`/api/users?role=${role}`)
      .then((response) => response.json())
      .then((page) => setUsers(page.items))
      .finally(() => setIsLoading(false));
  }, [role]);

  // ...
}
```

What goes wrong:

- Change the role twice, and the answers can arrive in the wrong order. The list then shows the wrong users.
- A failure looks like an empty list.
- Two components that need the users send two requests.
- After someone adds a user, this list does not know about it.

## Recommended implementation

Describe the data once, next to the request:

```ts
// src/features/users/api/users.queries.ts
export const userKeys = createQueryKeys('users');

export function usersQueryOptions(params: UserListParams) {
  return queryOptions({
    queryKey: userKeys.list(params),
    queryFn: ({ signal }) => fetchUsers(params, signal),
    // Keeps the current rows on screen while the next page or filter loads. An empty list is not
    // worth keeping: its explanation would be wrong for the next one.
    placeholderData: (previousPage) => (previousPage?.items.length ? previousPage : undefined),
  });
}
```

The route starts the request, while the code of the page is still loading:

```tsx
// src/app/router/routes/dashboard/users/index.tsx
  loader: ({ context: { queryClient }, deps }) => {
    const { pageSize } = usePreferencesStore.getState();
    void queryClient.query(usersQueryOptions({ ...deps, pageSize })).catch(noop);
  },
```

The component reads the same description:

```tsx
// src/features/users/components/UsersPage.tsx
const usersQuery = useQuery(usersQueryOptions(params));
```

## Explanation

- **The key is the identity of the data.** It contains everything that changes the answer. Two components with the same key share one request and one copy.
- **`signal` cancels what nobody needs anymore.** When the filter changes, the old request stops, so a late answer cannot overwrite a new one.
- **Keys form a tree.** After a new user, `userKeys.lists` refreshes every list. The details of other users stay as they are.
- **The defaults fit most cases.** They are in `src/lib/query/query-client.ts`: current for 30 seconds, two more attempts after temporary failures, and one place that handles 401.

| Field               | Meaning                                                          |
| ------------------- | ---------------------------------------------------------------- |
| `isPending`         | There is no data yet. Show a placeholder.                        |
| `isLoadingError`    | The first attempt failed. Show the error and a way to try again. |
| `isPlaceholderData` | You see the previous page, and the next one is on its way.       |
| `isFetching`        | A request is running, maybe in the background.                   |

For lists that grow at the end, such as "Show older activity", use `infiniteQueryOptions`:

```ts
// src/features/dashboard/api/dashboard.queries.ts
export const activityQueryOptions = infiniteQueryOptions({
  queryKey: dashboardKeys.activity,
  queryFn: ({ pageParam, signal }) => fetchActivity(pageParam, signal),
  initialPageParam: null as string | null,
  getNextPageParam: (lastPage) => lastPage.nextCursor,
  ...alwaysCurrent,
});
```

## When to use

For everything that comes from a server, even when only one component needs it.

## When not to use

- For values that exist only in the browser. Use `useState`, the URL or a store.
- To change data on the server. That is a [mutation](../api/mutations.md).
- To copy the result into `useState` or a store. Calculate what you need from it while rendering, or with `select`.

## Working TypeScript example

A notice above the list of products. It uses the same query as the list, so it costs no extra request. `select` turns the list into a number, and the notice renders again only when that number changes.

```tsx
// src/features/products/components/LowStockNotice.tsx
import { useQuery } from '@tanstack/react-query';

import { Alert } from '@/components/feedback/Alert';
import { pluralize } from '@/lib/utils/pluralize';

import { productsQueryOptions } from '../api/products.queries';
import type { Product } from '../types/product.types';
import { getStockLevel } from '../utils/getStockLevel';

function countProductsToOrder(products: Product[]): number {
  return products.filter(({ stock }) => getStockLevel(stock) !== 'available').length;
}

/** Shows nothing while the products load or when they fail. The list below takes care of that. */
export function LowStockNotice() {
  const { data: count = 0 } = useQuery({ ...productsQueryOptions, select: countProductsToOrder });

  if (count === 0) return null;

  return <Alert variant="warning">Low or sold out: {pluralize(count, 'product')}</Alert>;
}
```

`countProductsToOrder` is defined outside of the component. TanStack Query then runs it only when the products have changed.
