import { http, HttpResponse } from 'msw/http';

import { apiBaseUrl, expect, test } from './support/test';

test('an administrator adds, finds, changes and deletes a user', async ({ page }) => {
  await page.goto('/dashboard/users');

  await test.step('add', async () => {
    await page.getByRole('button', { name: 'Add user' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Full name').fill('Ada Lovelace');
    await dialog.getByLabel('Email address').fill('ada@example.com');
    await dialog.getByLabel('Role').click();
    await page.getByRole('option', { name: 'Editor' }).click();
    await dialog.getByRole('button', { name: 'Add user' }).click();

    await expect(page.getByText('Ada Lovelace was added')).toBeVisible();
    await expect(dialog).toBeHidden();
  });

  await test.step('find', async () => {
    await page.getByRole('searchbox', { name: 'Search users' }).fill('ada@');

    await expect(page.getByText('Showing 1 to 1 of 1')).toBeVisible();
    await expect(page).toHaveURL(/search=ada/);
    await expect(page.getByRole('row', { name: /Ada Lovelace/ })).toContainText('Editor');
  });

  await test.step('edit', async () => {
    await page.getByRole('button', { name: 'Actions for Ada Lovelace' }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Full name').fill('Ada King');
    await dialog.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByRole('link', { name: 'Ada King' })).toBeVisible();
  });

  await test.step('change the role', async () => {
    await page.getByRole('button', { name: 'Actions for Ada King' }).click();
    await page.getByRole('menuitem', { name: 'Change role' }).click();
    await page.getByRole('menuitemradio', { name: 'Admin', exact: true }).click();
    await page.getByRole('button', { name: 'Change role' }).click();

    await expect(page.getByRole('row', { name: /Ada King/ })).toContainText('Admin');
  });

  await test.step('delete', async () => {
    await page.getByRole('button', { name: 'Actions for Ada King' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete user' }).click();

    await expect(page.getByText('Ada King was deleted')).toBeVisible();
    await expect(page.getByText('No users match your filters')).toBeVisible();
  });
});

test('a half-typed end date does not count as no end date', async ({ page }) => {
  await page.goto('/dashboard/users');
  await page.getByRole('button', { name: 'Add user' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name').fill('Ada Lovelace');
  await dialog.getByLabel('Email address').fill('ada@example.com');

  await dialog.getByLabel('Access ends').focus();
  await page.keyboard.type('0531'); // The month and the day. The year is missing.
  await dialog.getByRole('button', { name: 'Add user' }).click();

  await expect(dialog.getByText('Choose a valid date')).toBeVisible();
  await expect(page.getByText('Ada Lovelace was added')).toBeHidden();
});

test('the reason for a refused change is on screen, even in a long form', async ({
  network,
  page,
}) => {
  await page.goto('/dashboard/users');
  network.use(
    http.patch(`${apiBaseUrl}/users/:userId`, () =>
      HttpResponse.json({ detail: 'This account is locked.' }, { status: 409 }),
    ),
  );

  await page.getByRole('button', { name: 'Actions for Priya Nair' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Notes').fill('Works from home.');
  await dialog.getByRole('button', { name: 'Save changes' }).click();

  await expect(dialog.getByText('This account is locked.')).toBeInViewport();
});

test('several users can be deleted at once', async ({ page }) => {
  await page.goto('/dashboard/users');

  await page.getByRole('checkbox', { name: 'Select Priya Nair' }).click();
  await page.getByRole('checkbox', { name: 'Select Aiko Tanaka' }).click();
  await page.getByRole('button', { name: 'Delete selected' }).click();
  await page.getByRole('button', { name: 'Delete 2 users' }).click();

  await expect(page.getByText('Showing 1 to 10 of 55')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Priya Nair' })).toBeHidden();
});

test('a link to a filtered and sorted list shows the same list after a reload', async ({
  page,
}) => {
  await page.goto('/dashboard/users');
  await page.getByRole('combobox', { name: 'Filter by status' }).click();
  await page.getByRole('option', { name: 'Suspended' }).click();
  await page.getByRole('button', { name: 'Name' }).click();
  await expect(page.getByRole('row').nth(1)).toContainText('Bao Nguyen');

  await page.reload();

  await expect(page.getByRole('row').nth(1)).toContainText('Bao Nguyen');
  await expect(page.getByText('Showing 1 to 5 of 5')).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/dashboard\/users\?status=suspended$/);
  await expect(page.getByRole('row').nth(1)).not.toContainText('Bao Nguyen');
});
