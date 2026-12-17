import { expect, test } from './support/test';

const WARNING = 'Are you still there?';

test.beforeEach(({ page }) => page.clock.install());

test('a warning leaves an open form as it is', async ({ page }) => {
  await page.goto('/dashboard/users');
  await page.getByRole('button', { name: 'Add user' }).click();
  const nameField = page.getByRole('dialog').getByLabel('Full name');
  await nameField.fill('Ada Lovelace');

  await page.clock.fastForward('13:30');
  const warning = page.getByRole('alertdialog', { name: WARNING });
  await expect(warning).toContainText(/signed out in 1:\d\d minutes/);
  await warning.getByRole('button', { name: 'Stay signed in' }).click();

  await expect(warning).toBeHidden();
  await expect(nameField).toHaveValue('Ada Lovelace');
  await expect(nameField).toBeFocused();
});

test('nothing stays on the screen of someone who is gone', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('link', { name: /^All users/ }).click();
  await expect(page.getByRole('link', { name: 'Priya Nair' })).toBeVisible();

  await page.clock.fastForward('20:00');
  await expect(page.getByText(/^You were signed out because/)).toBeVisible();

  // The way back in the browser history leads through the sign-in as well.
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  await expect(page.getByText('Priya Nair')).toHaveCount(0);
});
