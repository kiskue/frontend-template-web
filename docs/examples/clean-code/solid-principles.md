# SOLID principles

## Problem

SOLID was written for classes, and React code has almost none. The ideas behind it are still useful, because components and functions suffer from the same two problems: a change spreads too far, or a part cannot be replaced.

## Incorrect implementation

```ts incorrect
// Knows every discount, every customer and the API. Each new campaign changes this function.
export async function getDiscount(order: Order, customer: Customer) {
  if (customer.isNew) {
    return 500;
  } else if (order.items.length >= 10) {
    return order.total * 0.05;
  } else if (new Date().getMonth() === 11) {
    const response = await fetch('/api/campaigns/christmas');
    return (await response.json()).discount;
  }
  return 0;
}
```

## Recommended implementation

**S, single responsibility.** One reason to change. See [Single responsibility](single-responsibility.md).

**O, open for extension, closed for modification.** A table gets row menus without knowing what is in them:

```tsx
// src/features/users/components/UsersPage.tsx
          renderRowActions={(user) => (
            <UserRowActions
```

**L, a replacement keeps the promises of the original.** `SubmitButton` accepts everything that `Button` accepts, except what it decides itself. Wherever a button works, it works too:

```tsx
// src/components/forms/SubmitButton.tsx
interface SubmitButtonProps extends Omit<
  ComponentProps<typeof Button>,
  'type' | 'asChild' | 'isInactive'
> {
```

**I, ask only for what you need.** The layout does not take the whole session, only the part that it shows:

```tsx
// src/app/layouts/DashboardLayout.tsx
interface DashboardLayoutProps {
  user: Session['user'];
```

**D, depend on a description and not on a detail.** The query client has to react when a session ends. It does not import the router to do that, it asks for a function:

```ts
// src/lib/query/query-client.ts
interface QueryClientOptions {
  /** Called when the API rejects the session. */
  onUnauthorized?: () => void;
```

`src/app/createAppRuntime.ts` knows both and connects them.

## Explanation

The last one matters most in a frontend. It is the reason why `src/lib` works without `src/app`, why tests can start the app with another browser history, and why a different sign-in system only needs a new `AuthService`.

In React, "depend on a description" rarely needs a class or a container. A prop, a parameter or a small interface is enough.

## When to use

- A change in one place forces changes in many others.
- A test has to replace half of the app to check one rule.
- A list of `if` or `switch` cases grows with every feature.

## When not to use

- Do not add an interface for something that exists only once and will stay that way. `apiClient` is imported directly, because there is one API.
- Two cases in an `if` are clearer than an extension mechanism. Wait for the third one.

## Working TypeScript example

Each discount is a function of the same shape. A new campaign adds a function and changes none that exist:

```ts
// src/features/orders/utils/discounts.ts
interface DiscountContext {
  totalInCents: number;
  itemCount: number;
  isFirstOrder: boolean;
}

/** Returns a discount in cents, or 0 when the rule does not apply. */
export type DiscountRule = (context: DiscountContext) => number;

export const volumeDiscount: DiscountRule = ({ totalInCents, itemCount }) =>
  itemCount >= 10 ? Math.round(totalInCents * 0.05) : 0;

/** A function that creates a rule, for campaigns that only differ in a value. */
export function createWelcomeDiscount(amountInCents: number): DiscountRule {
  return ({ isFirstOrder, totalInCents }) =>
    isFirstOrder ? Math.min(amountInCents, totalInCents) : 0;
}

/** Discounts are not added up. The customer gets the best one. */
export function findBestDiscount(context: DiscountContext, rules: readonly DiscountRule[]): number {
  return Math.max(0, ...rules.map((rule) => rule(context)));
}
```

`findBestDiscount` depends on the description `DiscountRule`. It never learns which campaigns exist, so a test can pass a rule of its own:

```ts
// tests/unit/features/discounts.test.ts
import { expect, it } from 'vitest';

import {
  createWelcomeDiscount,
  findBestDiscount,
  volumeDiscount,
} from '@/features/orders/utils/discounts';

const order = { totalInCents: 20_000, itemCount: 12, isFirstOrder: true };

it('gives the customer the best discount', () => {
  expect(findBestDiscount(order, [volumeDiscount, createWelcomeDiscount(500)])).toBe(1000);
  expect(findBestDiscount(order, [volumeDiscount, createWelcomeDiscount(1500)])).toBe(1500);
});

it('gives no discount when no rule applies', () => {
  expect(findBestDiscount(order, [])).toBe(0);
});
```

The server has to calculate the discount again. What the browser shows is a preview.
