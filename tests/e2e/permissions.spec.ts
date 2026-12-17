import { expect, test } from './support/test';

test.describe('an editor', () => {
  test.use({ role: 'editor' });

  test('learns why a page stays closed, and finds the way back', async ({ page }) => {
    await page.goto('/dashboard/users?role=admin');
    await expect(page.getByText('You do not have access to this page')).toBeVisible();
    await expect(page).toHaveURL('/dashboard/users?role=admin');

    await page.getByRole('link', { name: 'Go to the dashboard' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0);
  });
});

test.describe('an admin', () => {
  test.use({ role: 'admin' });

  test('can tell what is off limits', async ({ page }) => {
    await page.goto('/dashboard/users?role=admin');
    await page.getByRole('button', { name: 'Actions for Grace Kim' }).click();
    for (const name of ['Edit', 'Change role', 'Delete']) {
      await expect(page.getByRole('menuitem', { name })).toHaveCSS('opacity', '0.5');
    }
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Actions for Camille Laurent' }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Nobody can change their own role.')).toBeVisible();
    await expect(dialog.getByText('Nobody can change their own status.')).toBeVisible();
    for (const label of ['Role', 'Active', 'Invited', 'Suspended']) {
      await expect(dialog.getByText(label, { exact: true })).toHaveCSS('opacity', '0.5');
    }
  });

  test('loses the page when someone takes the role away', async ({ page, database }) => {
    await page.goto('/dashboard/users');
    await expect(page.getByRole('link', { name: 'Priya Nair' })).toBeVisible();
    const { users, session } = database.read();
    database.write({
      users: users.map((user) =>
        user.id === session?.userId ? { ...user, role: 'viewer' } : user,
      ),
    });

    await page.getByRole('button', { name: 'Next page' }).click();

    await expect(page.getByText('You do not have access to this page')).toBeVisible();
  });
});
