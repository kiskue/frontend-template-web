# Single responsibility

## Problem

Code that has several reasons to change is changed often, by different people, and breaks in surprising places. A new currency format should not be able to break the request that saves an order.

## Incorrect implementation

```ts incorrect
export function useOrder(orderId: string) {
  const [order, setOrder] = useState<Order>();
  const user = useUserStore((state) => state.user);

  useEffect(() => {
    void fetch(`/api/orders/${orderId}`)
      .then((response) => response.json())
      .then(setOrder);
  }, [orderId]);

  const total = order?.lines.reduce((sum, line) => sum + line.quantity * line.price, 0) ?? 0;
  const totalText = `€${total.toFixed(2)}`;
  const canCancel = user.role === 'admin' || order?.status === 'draft';

  async function cancel() {
    await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    toast.success('Order cancelled');
    window.location.href = '/orders';
  }

  return { order, totalText, canCancel, cancel };
}
```

This hook changes when the API changes, when the calculation changes, when the format changes, when the rules for cancelling change, and when the page after it changes. You cannot use one part without the others.

## Recommended implementation

The users feature has a file for each reason to change:

| File in `src/features/users` | Changes when                                    |
| ---------------------------- | ----------------------------------------------- |
| `schemas/user.schema.ts`     | the API sends other fields                      |
| `api/users.api.ts`           | an address or a method changes                  |
| `api/users.queries.ts`       | data should be fresher, or kept longer          |
| `hooks/useCreateUser.ts`     | something else has to be refreshed after saving |
| `utils/user-options.ts`      | a status gets another name                      |
| `components/UsersPage.tsx`   | the page should look or behave differently      |

Each of them is short. This is everything that creating a user needs to know about requests:

```ts
// src/features/users/api/users.api.ts
export function createUser(user: NewUser): Promise<User> {
  return apiClient.post('/users', { body: user, schema: userSchema });
}
```

## Explanation

"One responsibility" does not mean "one line" or "one function per file". It means one reason to change. Ask: who would request a change to this code? If the answer is "the designer, the accountant and the backend team", it has three responsibilities.

The parts are also easier to find. Someone who wants to rename a role does not have to read the code that loads users.

## When to use

- A name needs the word "and", or it is vague because it has to cover too much: `useOrder`, `OrderManager`, `utils`.
- A test needs a server, a store and a router to check a calculation.
- Two people often change the same file for unrelated reasons.

## When not to use

- Do not cut code apart that always changes together. Four files that nobody can understand alone are worse than one that they can.
- The route files in `src/app/router/routes` connect several things on purpose. That is their one responsibility.

## Working TypeScript example

The calculation knows nothing about React, formats or requests:

```ts
// src/features/orders/utils/calculateOrderTotal.ts
export interface OrderLine {
  quantity: number;
  unitPriceInCents: number;
}

/** Calculates in cents, because 0.1 + 0.2 is not exactly 0.3 in JavaScript. */
export function calculateOrderTotal(lines: readonly OrderLine[]): number {
  return lines.reduce(
    (total, { quantity, unitPriceInCents }) => total + quantity * unitPriceInCents,
    0,
  );
}
```

The component knows where the total appears, and leaves the format to [a function that every feature can use](reusable-functions.md):

```tsx
// src/features/orders/components/OrderTotal.tsx
import { formatMoney } from '@/lib/utils/formatMoney';

import { calculateOrderTotal, type OrderLine } from '../utils/calculateOrderTotal';

interface OrderTotalProps {
  lines: readonly OrderLine[];
  currency: string;
}

export function OrderTotal({ lines, currency }: OrderTotalProps) {
  return (
    <p className="flex justify-between gap-4">
      <span>Total</span>
      <span className="font-semibold tabular-nums">
        {formatMoney(calculateOrderTotal(lines), currency)}
      </span>
    </p>
  );
}
```
