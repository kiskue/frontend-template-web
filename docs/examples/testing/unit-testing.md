# Unit tests

## Problem

Rules have corners: an empty name, the last day of a month, exactly five items. Trying them by hand takes minutes each time, and nobody does it twice.

## Incorrect implementation

```ts incorrect
vi.mock('@/lib/utils/getInitials');

describe('utils', () => {
  it('works', () => {
    vi.mocked(getInitials).mockReturnValue('AL');

    expect(getInitials('Ada Lovelace')).toBe('AL');
    expect(getInitials).toHaveBeenCalledTimes(1);
  });

  it('should format the date correctly', () => {
    expect(formatDate(new Date().toISOString())).toBe(new Date().toLocaleDateString());
  });
});
```

What goes wrong:

- The first test checks the mock. `getInitials` could be deleted, and it would still pass.
- The second test calculates the expected value in almost the same way as the code. Both can be wrong together.
- It depends on today's date and on the language of the computer.
- "works" and "correctly" do not say what is expected.

## Recommended implementation

Input, output, and a name that describes the rule:

```ts
// tests/unit/lib/utils.test.ts
describe('getInitials', () => {
  it.each([
    ['Ada Lovelace', 'AL'],
    ['  Juan Carlos de la Cruz ', 'JC'],
    ['Élodie', 'É'],
    ['', ''],
  ])('turns "%s" into "%s"', (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});
```

When a rule depends on the time, the test sets the time:

```ts
// tests/unit/lib/utils.test.ts
const now = new Date('2026-03-10T12:00:00Z');
```

## Explanation

- **Write the expected value by hand.** It is the one thing in the test that must not come from code.
- **Choose the corners.** One normal case, the smallest and the largest allowed value, the first one that is not allowed, nothing at all.
- **`it.each` makes a table of examples.** Each row is a test of its own, so you see at once which one fails.
- **Pass in what changes.** A function that gets `now`, `locale` or a random number as a parameter needs no tricks in its test.

All tests run in the time zone UTC and with fixed settings. `vitest.config.ts` takes care of that.

## When to use

For code that decides or calculates: functions, schemas, stores and hooks.

## When not to use

- Code that only passes values on. An integration test covers it on the way.
- Components. They are tested [the way people use them](component-testing.md).
- Other libraries. Zod has its own tests for `.min(1)`. Test the rules that you have built with it.

## Working TypeScript example

This test belongs to `getStockLevel` from [Bad and good components](../clean-code/bad-vs-good-components.md). The numbers are the corners of the rule:

```ts
// tests/unit/features/getStockLevel.test.ts
import { describe, expect, it } from 'vitest';

import { getStockLevel } from '@/features/products/utils/getStockLevel';

describe('getStockLevel', () => {
  it.each([
    [0, 'sold-out'],
    [1, 'low'],
    [5, 'low'],
    [6, 'available'],
  ])('calls a stock of %i "%s"', (stock, expected) => {
    expect(getStockLevel(stock)).toBe(expected);
  });
});
```

Run it while you work: `pnpm test:watch getStockLevel`.
