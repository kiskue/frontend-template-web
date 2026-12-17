# End-to-end tests

## Problem

All parts pass their tests, and the app still does not work: a script is blocked, a button is covered by the cookie banner, the page scrolls sideways on a phone. Only a real browser notices.

## Incorrect implementation

```ts incorrect
test('users', async ({ page }) => {
  await page.goto('http://localhost:5173/login');
  await page.fill('#email', 'the address of a colleague');
  await page.fill('#password', 'their real password');
  await page.click('.btn-primary');
  await page.waitForTimeout(3000);

  const rows = await page.$$('table tr');
  expect(rows.length).toBe(11);

  // The next test needs the user that this one has created.
  await createUser(page, 'Test User');
});
```

What goes wrong:

- Real credentials are in the code.
- Three seconds are too long on most days, and too short on the day that matters.
- The result depends on the data of a shared server.
- The next test fails when this one does, or when someone runs it alone.

## Recommended implementation

Each test starts at a known point, uses names that people can see, and has its own data:

```ts
// tests/e2e/users.spec.ts
test('several users can be deleted at once', async ({ page }) => {
  await page.goto('/dashboard/users');

  await page.getByRole('checkbox', { name: 'Select Priya Nair' }).click();
  await page.getByRole('checkbox', { name: 'Select Aiko Tanaka' }).click();
  await page.getByRole('button', { name: 'Delete selected' }).click();
  await page.getByRole('button', { name: 'Delete 2 users' }).click();

  await expect(page.getByText('Showing 1 to 10 of 55')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Priya Nair' })).toBeHidden();
});
```

A failing server is one line. `network` changes the answer for this test only:

```ts
// tests/e2e/errors.spec.ts
network.use(http.get(`${apiBaseUrl}/users`, () => new HttpResponse(null, { status: 403 })));
```

## Explanation

- **`expect(...)` waits.** It looks again until the page is ready, or fails after 15 seconds. That is why there is no `waitForTimeout` in this project. When you measure something yourself, use `expect.poll(...)`: Safari, for example, moves the focus first and scrolls a moment later.
- **The tests use the production build**, with the security headers of a real server. What passes here is what gets deployed.
- **The mock API runs in Playwright and not in the app.** `tests/e2e/support/test.ts` gives every test a database of its own. A test can also look into it, or change it, with `database`.
- **Each test runs in Chromium, Firefox and WebKit, the engine of Safari,** on a desktop and on a phone. Use `isMobile` or `browserName` when they differ. Safari does not focus a link or a button with the Tab key or a click, so use `focus()` when a test needs that.
- **Every crash fails the test**, even when the test was about something else.

When a test fails, run it again with `--trace on`. Then `pnpm exec playwright show-report` shows each step with a picture of the page.

## When to use

- The few journeys that must never break: signing in, the most important task of each feature.
- Things that only exist in a browser: layout, focus, history, headers.

## When not to use

- For every rule of a form. A component test is much faster and points to the mistake.
- To test the backend. These tests answer its requests themselves. A few checks against a test system are a good addition, in a project of their own.

## Working TypeScript example

This test belongs to the page from [Adding a feature](../../ADDING-FEATURES.md):

```ts
// tests/e2e/products.spec.ts
import { http, HttpResponse } from 'msw/http';

import { apiBaseUrl, expect, test } from './support/test';

test('the products are one click away from the dashboard', async ({ page }) => {
  await page.goto('/dashboard');

  await page.getByRole('link', { name: 'Products' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Lamp' })).toContainText('3 left');
});

test('the products come back after a failure', async ({ page, network }) => {
  network.use(http.get(`${apiBaseUrl}/products`, () => new HttpResponse(null, { status: 403 })));
  await page.goto('/dashboard/products');
  await expect(page.getByText('The products could not be loaded')).toBeVisible();

  network.resetHandlers();
  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(page.getByText('3 left')).toBeVisible();
});
```
