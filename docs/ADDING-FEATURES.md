# Adding a feature

This guide adds a page with a list of products in seven steps. Every file is small and has a single job. At the end the page has a loading, an error and an empty state, an entry in the navigation and a test.

Work from the data outwards: schema, request, query, component, route. Each step only needs the steps before it.

## 1. Describe the data

The schema says what the API sends. The type is derived from it, so the two can never disagree.

```ts
// src/features/products/schemas/product.schema.ts
import { z } from 'zod';

/** A product as the API returns it. */
export const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  stock: z.number().int().nonnegative(),
});

export const productListSchema = z.array(productSchema);
```

```ts
// src/features/products/types/product.types.ts
import type { z } from 'zod';

import type { productSchema } from '../schemas/product.schema';

export type Product = z.infer<typeof productSchema>;
```

## 2. Load the data

One file knows the address, the other knows how the answer is cached. Components only use the second one.

```ts
// src/features/products/api/products.api.ts
import { apiClient } from '@/lib/api/client';

import { productListSchema } from '../schemas/product.schema';
import type { Product } from '../types/product.types';

export function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  return apiClient.get('/products', { schema: productListSchema, signal });
}
```

```ts
// src/features/products/api/products.queries.ts
import { queryOptions } from '@tanstack/react-query';

import { createQueryKeys } from '@/lib/query/query-keys';

import { fetchProducts } from './products.api';

export const productKeys = createQueryKeys('products');

export const productsQueryOptions = queryOptions({
  queryKey: productKeys.lists,
  queryFn: ({ signal }) => fetchProducts(signal),
});
```

## 3. Show the data

Handle every state: loading, failed, empty, and finally the list. `isLoadingError` is true only when there is nothing to show. A failed refresh keeps the old list on screen, and the app reports it in a message.

```tsx
// src/features/products/components/ProductsPage.tsx
import { useQuery } from '@tanstack/react-query';
import { PackageIcon } from 'lucide-react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { getErrorMessage } from '@/lib/api/errors';

import { productsQueryOptions } from '../api/products.queries';

export function ProductsPage() {
  return (
    <PageContainer>
      <PageHeader title="Products" description="Everything you sell, and how much is left." />
      <ProductList />
    </PageContainer>
  );
}

function ProductList() {
  const productsQuery = useQuery(productsQueryOptions);

  if (productsQuery.isPending) return <LoadingState label="Loading products" />;
  if (productsQuery.isLoadingError) {
    return (
      <ErrorState
        title="The products could not be loaded"
        description={getErrorMessage(productsQuery.error)}
        onRetry={() => void productsQuery.refetch()}
        isRetrying={productsQuery.isFetching}
      />
    );
  }
  if (productsQuery.data.length === 0) {
    return (
      <EmptyState
        icon={PackageIcon}
        title="No products yet"
        description="Products appear here as soon as someone adds one."
      />
    );
  }

  return (
    <ul className="divide-y rounded-lg border bg-card">
      {productsQuery.data.map((product) => (
        <li key={product.id} className="flex justify-between gap-4 px-4 py-3">
          <span className="min-w-0 wrap-break-word">{product.name}</span>
          <span className="shrink-0 text-muted-foreground tabular-nums">{product.stock} left</span>
        </li>
      ))}
    </ul>
  );
}
```

## 4. Publish what others may use

`index.ts` is the front door of the feature. The rest of the app can only import what it exports; ESLint reports everything else.

```ts
// src/features/products/index.ts
export { productsQueryOptions } from './api/products.queries';
export { ProductsPage } from './components/ProductsPage';
export type { Product } from './types/product.types';
```

## 5. Answer the request without a backend

Skip this step when your backend already has the endpoint.

```ts
// src/mocks/handlers/products.handlers.ts
import { http, HttpResponse } from 'msw/http';

import type { Product } from '@/features/products';

import type { HandlerOptions } from '../handler.types';
import { requireUser } from '../session';

const PRODUCTS: Product[] = [
  { id: 'prd_1', name: 'Desk', stock: 12 },
  { id: 'prd_2', name: 'Lamp', stock: 3 },
];

export function createProductsHandlers({ baseUrl, database }: HandlerOptions) {
  return [
    http.get(`${baseUrl}/products`, () => {
      requireUser(database);

      return HttpResponse.json(PRODUCTS);
    }),
  ];
}
```

Add it to the list in `src/mocks/handlers/index.ts`, above the `http.all` handler that catches unknown addresses:

```ts unchecked
...createProductsHandlers(options),
```

`requireUser()` refuses everyone who is not signed in. To keep changes that people make in the demo, store the products in `src/mocks/database.ts` like the users.

## 6. Give it an address

The name of a file in `src/app/router/routes/` is its address. The dev server notices the new file and updates `src/app/router/routeTree.gen.ts`, which makes every link to the page type-safe. Never edit that file by hand.

```tsx unchecked
// src/app/router/routes/dashboard/products.tsx
import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { ProductsPage, productsQueryOptions } from '@/features/products';

export const Route = createFileRoute('/dashboard/products')({
  // Starts the request while the code of the page is still loading.
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(productsQueryOptions).catch(noop);
  },
  staticData: { breadcrumb: 'Products' },
  head: () => createPageTitle('Products'),
  component: ProductsPage,
});
```

Everything below `dashboard/` asks for a sign-in and appears inside the dashboard layout. To open the page only for some roles, [protect it](PERMISSIONS.md#protect-a-page). A file in `routes/_main/` becomes a public page instead, which [search engines may show](SEO.md#add-a-public-page).

Add the link to `src/app/config/navigation.ts`, with an icon from `lucide-react`:

```ts unchecked
{ label: 'Products', icon: PackageIcon, to: '/dashboard/products' },
```

## 7. Test it like someone who uses it

```tsx
// tests/integration/products.test.tsx
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

describe('the product list', () => {
  it('shows how much is left', async () => {
    renderApp({ path: '/dashboard/products' });

    expect(await screen.findByText('Lamp')).toBeInTheDocument();
    expect(screen.getByText('3 left')).toBeInTheDocument();
  });

  it('says so when there is nothing to show', async () => {
    renderApp({ path: '/dashboard/products' });
    server.use(http.get('/api/products', () => HttpResponse.json([])));

    expect(await screen.findByText('No products yet')).toBeInTheDocument();
  });
});
```

Then run the checks that need no browser:

```sh
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

The documentation quotes code from `src`, and a test compares the two. When you change a file that is quoted, the test names the document. Copy the new lines into it.

## Where to go from here

| You want to | Read |
| --- | --- |
| create, change or delete records | [Mutations](examples/api/mutations.md), and `src/features/users/hooks/` |
| add a form | [React Hook Form and Zod](examples/forms/react-hook-form-zod.md) |
| filter, sort or page through a long list | [URL state](examples/state-management/url-state.md), then [tables](COMPONENT-GUIDELINES.md#tables). The audit log is a short example. |
| decide who may open or change something | [Roles and permissions](PERMISSIONS.md) |
| build a component that others can use | [Component guidelines](COMPONENT-GUIDELINES.md) |
| use data from another feature | Import it from `@/features/<name>`. Only in one direction: two features that import each other are one feature in two folders. |

## Removing the demo

Wait until you have a page of your own. The sign-in, the users with their roles, the audit log and the settings are a base that most projects keep. The home page and the dashboard are examples. To remove a part:

1. Keep `pnpm dev` running. It updates the list of routes. Without it, the type check does not notice that a page is gone.
2. Delete the routes, the folder in `src/features`, the handlers in `src/mocks/handlers` and the tests of the feature. The dashboard counts users, so it has to go before the users do. Keep the file `src/app/router/routes/dashboard/index.tsx`, and let it show a page of yours: everybody lands there after the sign-in.
3. Run `pnpm typecheck`. It names every place that still needs a deleted part: the navigation, the home page, the data of the mock API.
4. Run `pnpm test`. It names the tests that use a demo page to check what all pages share, such as the way back after signing in. Let them open one of your pages.
5. The same command lists the documents that quote deleted code. Quote your own code instead, or delete the documents that you do not need.

Does another system manage your users, such as an identity provider? Then you can delete that feature as well. The mock API still needs accounts to sign in with, so give `src/mocks/database.ts` a small type of its own with the fields that `src/mocks/session.ts` reads.

## Checklist

- [ ] Every request goes through `apiClient` and has a schema.
- [ ] The page has a loading, an error and an empty state.
- [ ] State is where it belongs: server data in queries, filters in the URL, the rest in `useState`. See [State management](STATE-MANAGEMENT.md).
- [ ] The page works at a width of 320 pixels, in both themes and with the keyboard alone.
- [ ] People see only what their role allows, and the server refuses the rest.
- [ ] `index.ts` exports only what others need.
- [ ] A test covers what people do with the feature, and what they see when something fails.
