import { http, HttpResponse } from 'msw/http';

import { apiBaseUrl, appName, expect, test } from './support/test';

test('a list that cannot be loaded can be loaded again', async ({ page, network }) => {
  network.use(http.get(`${apiBaseUrl}/users`, () => new HttpResponse(null, { status: 403 })));
  await page.goto('/dashboard/users');
  await expect(page.getByText('The users could not be loaded')).toBeVisible();

  network.resetHandlers();
  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(page.getByText('Showing 1 to 10 of 57')).toBeVisible();
});

test('a form keeps its values when the connection is lost', async ({ page, network }) => {
  await page.goto('/dashboard/users');
  await page.getByRole('button', { name: 'Add user' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name').fill('Ada Lovelace');
  await dialog.getByLabel('Email address').fill('ada@example.com');
  network.use(http.post(`${apiBaseUrl}/users`, () => HttpResponse.error(), { once: true }));

  await dialog.getByRole('button', { name: 'Add user' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByLabel('Full name')).toHaveValue('Ada Lovelace');

  await dialog.getByRole('button', { name: 'Add user' }).click();
  await expect(page.getByText('Ada Lovelace was added')).toBeVisible();
});

test('the end of the session leads to the sign-in page and back', async ({ page, database }) => {
  await page.goto('/dashboard/users');
  await expect(page.getByText('Showing 1 to 10 of 57')).toBeVisible();
  database.write({ session: null });

  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText(/^Your session has ended/)).toBeVisible();
  await page.getByLabel('Email address').fill('superadmin@example.com');
  await page.getByLabel('Password', { exact: true }).fill('any password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Showing 11 to 20 of 57')).toBeVisible();
});

test('an unknown address explains itself and leads back', async ({ page }) => {
  await page.goto('/dashboard/nowhere');

  await expect(page.getByText('There is no page at this address')).toBeVisible();
  await expect(page).toHaveTitle(`Page not found - ${appName}`);
});
