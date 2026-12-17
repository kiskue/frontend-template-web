# Reusable functions

## Problem

A function that quietly reads a store, the clock or a whole record works in the one place it was written for. The next person cannot use it and writes another one.

## Incorrect implementation

```ts incorrect
export function formatUserInfo(user: User, showTime: boolean, short?: boolean, isAdmin = false) {
  const { dateFormat } = usePreferencesStore.getState();
  let result = '';

  if (user) {
    if (isAdmin) {
      result += user.email + ' ';
    }
    if (dateFormat === 'iso') {
      result += user.createdAt.slice(0, showTime ? 16 : 10);
    } else {
      result += new Date(user.createdAt).toLocaleDateString();
    }
  }

  return short ? result.slice(0, 10) : result;
}
```

What goes wrong:

- `formatUserInfo(user, true, false, true)` says nothing to a reader.
- It needs a complete user to format one date.
- It reads the store once. The text on screen does not change when the setting does.
- The result depends on the computer it runs on, so a test passes here and fails there.

## Recommended implementation

Ask for the values you need, return a value, and touch nothing else:

```ts
// src/lib/utils/getInitials.ts
/** Returns up to two initials for an avatar: "Ada Lovelace" becomes "AL". */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const firstWord = words.at(0) ?? '';
  const lastWord = words.length > 1 ? (words.at(-1) ?? '') : '';

  return `${getFirstCharacter(firstWord)}${getFirstCharacter(lastWord)}`.toUpperCase();
}
```

When a function needs a setting, keep it free of the store and connect the two in a small hook:

```ts
// src/hooks/useDateFormatter.ts
/** Returns a function that writes dates in the format chosen under Settings. */
export function useDateFormatter(): (value: string) => string {
  const dateFormat = usePreferencesStore((state) => state.dateFormat);

  return (value) => formatDate(value, dateFormat);
}
```

## Explanation

- **Same input, same output.** `formatDate(value, format, locale)` can be tested in one line, because everything it depends on is in the call.
- **Small parameters.** A function that takes a name works for users, customers and authors. One that takes a user works for users.
- **No boolean switches.** `true` and `false` in a call explain nothing, and each switch doubles what has to be tested. Write two functions, or pass a value with a name, such as `'medium'` or `'iso'`.
- **The hook does the connecting.** Components that use it render again when the setting changes.

## When to use

Move a function to `src/lib/utils` when a second feature needs it and its name makes sense without knowing either of them.

## When not to use

- A function that is used in one file stays in that file.
- A function that only makes sense for users stays in `src/features/users/utils`, even when several components use it.
- Before you write a function for lists, text or dates, look at what JavaScript has: `Intl`, `Object.groupBy`, `toSorted`, `structuredClone`.

## Working TypeScript example

```ts
// src/lib/utils/formatMoney.ts
import { getLocale } from './getLocale';

/** Formats an amount that is given in cents, for example "€1,234.50". */
export function formatMoney(amountInCents: number, currency: string, locale = getLocale()): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amountInCents / 100);
}
```

Components leave out `locale`. `getLocale()` then picks the format that fits the language of the page and the region of the person. Tests set it and get the same result on every computer:

```ts
// tests/unit/lib/formatMoney.test.ts
import { expect, it } from 'vitest';

import { formatMoney } from '@/lib/utils/formatMoney';

it.each([
  [123_450, 'EUR', '€1,234.50'],
  [5, 'USD', '$0.05'],
  [-990, 'EUR', '-€9.90'],
])('formats %i cents in %s as %s', (amountInCents, currency, expected) => {
  expect(formatMoney(amountInCents, currency, 'en-US')).toBe(expected);
});
```
