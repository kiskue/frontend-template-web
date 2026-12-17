# Error handling

## Problem

Requests fail in many ways: no connection, no answer, no permission, wrong input, a crashed server. If every component handles that on its own, people see "Failed to fetch", an endless spinner, or nothing.

## Incorrect implementation

```ts incorrect
try {
  const response = await fetch('/api/users', { method: 'POST', body: JSON.stringify(user) });
  if (response.status === 400) {
    alert('Error 400');
  }
} catch (error: any) {
  console.log(error);
  alert(error.message);
}
```

What goes wrong:

- A 500 passes without a word.
- "Error 400" and "Failed to fetch" do not tell anyone what to do.
- The message of a crashed server can contain parts of its code or its database.

## Recommended implementation

The API layer turns every failure into one type, with a text that can be shown:

```ts
// src/lib/api/errors.ts
export function createHttpError(status: number, body: unknown): ApiError {
  const problem = problemDetailsSchema.parse(body);
  // The text of a 5xx answer is written for developers and can reveal how the server works.
  const serverMessage = status < 500 ? (problem.detail ?? problem.title) : undefined;
```

Each place that shows an error asks for the text in the same way:

```tsx
// src/features/users/components/UsersPage.tsx
<ErrorState
  title="The users could not be loaded"
  description={getErrorMessage(usersQuery.error)}
  onRetry={() => void usersQuery.refetch()}
  isRetrying={usersQuery.isFetching}
/>
```

## Explanation

Every failure has one place that deals with it:

| What failed | What people see | Where |
| --- | --- | --- |
| Loading, and there is nothing to show yet | `ErrorState` with "Try again" | the component with the query |
| Refreshing data that is already on screen | a message in the corner, and the old data | `src/app/createAppRuntime.ts` |
| Sending a form | messages next to the fields, or above the form | `applyApiError()` |
| Another action | a message that says what did not happen | `onError` of the mutation |
| The session has ended (401) | the sign-in page, and the same place afterwards | `src/lib/query/query-client.ts` |
| A bug in a component | an error page inside of the layout | `src/app/router/RouteError.tsx` |

A good message says what did not work and what to do next: "The server could not be reached. Check your connection and try again." Status codes and technical terms are for the monitoring.

Temporary failures are repeated up to two times before anyone sees them. A change is never repeated automatically, because it could happen twice.

## When to use

Show every error that someone can notice. Use `hasStatus(error, 409)` or `error.code` when one case needs a better answer than the general one.

## When not to use

- A cancelled request is not an error. The client and TanStack Query already ignore it.
- Do not catch an error only to log it. Without `catch` it reaches the place that can show it.
- Do not check `error.message`. Texts change. `status` and `code` are made for decisions.

## Working TypeScript example

Two people want the last lamp. The server answers the slower one with 409, which needs a better explanation than "failed", and a list that is up to date:

```ts
// src/features/products/api/reservations.api.ts
import { apiClient, noContent } from '@/lib/api/client';

export function reserveProduct(productId: string): Promise<void> {
  return apiClient.post('/reservations', { body: { productId }, schema: noContent });
}
```

```ts
// src/features/products/hooks/useReserveProduct.ts
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getErrorMessage, hasStatus } from '@/lib/api/errors';

import { productKeys } from '../api/products.queries';
import { reserveProduct } from '../api/reservations.api';

export function useReserveProduct() {
  return useMutation({
    mutationFn: reserveProduct,
    onSuccess: () => toast.success('The product is reserved for you'),
    onError: (error) => {
      if (hasStatus(error, 409)) {
        toast.error('Someone else was faster', { description: 'The list shows what is left.' });
      } else {
        toast.error('The product was not reserved', { description: getErrorMessage(error) });
      }
    },
    // After a success and after a conflict the number in the list is wrong.
    onSettled: (_result, _error, _productId, _onMutateResult, { client }) =>
      client.invalidateQueries({ queryKey: productKeys.lists }),
  });
}
```

A lost connection, a server failure and an ended session need no code here. They already have an answer.
