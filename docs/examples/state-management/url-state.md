# URL state

## Problem

Someone filters a list, opens an entry, goes back, and the filter is gone. Or they send the link to a colleague, who sees something else.

## Incorrect implementation

```tsx incorrect
function UsersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Better, but now two places hold the same value, and nobody checks what is in the address.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setPage(Number(params.get('page')));
  }, []);

  useEffect(() => {
    window.history.replaceState(null, '', `?search=${search}&page=${page}`);
  }, [search, page]);

  // ...
}
```

`?page=abc` becomes `NaN`, `?search=a&b` loses half of its text, and the back button does nothing.

## Recommended implementation

The address is the only place for these values. A schema describes them:

```ts
// src/features/users/schemas/user-search.schema.ts
export const userSearchSchema = z.object({
  // The router reads "?search=1234" as a number. Here, everything is text.
  search: z.coerce.string<string>().trim().default('').catch(''),
  role: z.enum(USER_ROLES).optional().catch(undefined),
  status: z.enum(USER_STATUSES).optional().catch(undefined),
  sort: z.enum(USER_SORT_FIELDS).default('createdAt').catch('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc').catch('desc'),
  page: z.number().int().min(1).default(1).catch(1),
});
```

The route checks the address with it:

```tsx
// src/app/router/routes/dashboard/users/index.tsx
export const Route = createFileRoute('/dashboard/users/')({
  validateSearch: userSearchSchema,
  // Keeps default values out of the URL: "/users" instead of "/users?page=1&sort=createdAt&...".
  search: { middlewares: [stripSearchParams(userSearchSchema.parse({}))] },
```

It passes the values and a function that changes them to the page:

```tsx
// src/app/router/routes/dashboard/users/index.tsx
function UsersRoute() {
  const navigate = Route.useNavigate();
  const listProps = useListPage<UserSearch>((update) => navigate(update));
  const currentUser = useCurrentUser();

  return <UsersPage search={Route.useSearch()} currentUser={currentUser} {...listProps} />;
}
```

`useListPage` is the same for every list. This is how it changes the address:

```ts
// src/app/router/useListPage.ts
await navigate({
  search: (previous) => ({ ...previous, page: 1, ...changes }),
  // Typing would otherwise add an entry to the browser history at every pause.
  replace: isTyping,
});
```

## Explanation

- **`.catch()` and not only `.default()`.** A default covers a value that is missing. `catch` also covers one that is wrong, so an edited or outdated link still opens the page.
- **A new filter starts on page 1.** Page 7 of the old list probably does not exist in the new one. `useListPage` resets the page unless the change is about the page itself.
- **The page does not know about the router.** It has `search` and `onSearchChange`. Tests and Storybook can show it without an address.
- **Links are checked too.** `<Link to="/dashboard/users" search={{ role: 'amdin' }}>` does not compile.

## When to use

For everything that describes what the page shows: filters, sorting, the page number, the open tab, the selected period.

## When not to use

- Text in a form that is not sent yet.
- Open menus and dialogs, unless somebody should be able to link to them.
- Personal settings such as the number of rows. They belong to a person and not to a link, so they are in the preferences store.
- Anything confidential. Addresses end up in the history, in logs and in screenshots.

## Working TypeScript example

```ts
// src/features/products/schemas/product-search.schema.ts
import { z } from 'zod';

export const productSearchSchema = z.object({
  search: z.coerce.string<string>().trim().default('').catch(''),
  isLowStockOnly: z.boolean().default(false).catch(false),
});

export type ProductSearch = z.infer<typeof productSearchSchema>;
```

This list is short enough to filter in the browser. Both the list and the address stay in one place, and the result is calculated from them:

```ts
// src/features/products/utils/filterProducts.ts
import type { ProductSearch } from '../schemas/product-search.schema';
import type { Product } from '../types/product.types';

import { getStockLevel } from './getStockLevel';

export function filterProducts(
  products: readonly Product[],
  { search, isLowStockOnly }: ProductSearch,
): Product[] {
  const searchText = search.toLocaleLowerCase();

  return products.filter(
    ({ name, stock }) =>
      name.toLocaleLowerCase().includes(searchText) &&
      (!isLowStockOnly || getStockLevel(stock) !== 'available'),
  );
}
```

In the route from [Adding a feature](../../ADDING-FEATURES.md#6-give-it-an-address), add the schema and pass the values on:

```tsx unchecked
export const Route = createFileRoute('/dashboard/products')({
  validateSearch: productSearchSchema,
  search: { middlewares: [stripSearchParams(productSearchSchema.parse({}))] },
  component: ProductsRoute,
});

function ProductsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <ProductsPage
      search={search}
      onSearchChange={(changes) =>
        void navigate({ search: (previous) => ({ ...previous, ...changes }), replace: true })
      }
    />
  );
}
```
