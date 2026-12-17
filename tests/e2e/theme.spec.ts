import { expect, test } from './support/test';

test('a chosen theme applies everywhere and survives a reload', async ({ page }) => {
  await page.goto('/dashboard/settings');
  const root = page.locator('html');
  await expect(root).not.toHaveClass(/dark/);

  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(root).toHaveClass(/dark/);

  await page.goto('/');
  await expect(root).toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Change theme' }).click();
  await page.getByRole('menuitemradio', { name: 'Light' }).click();
  await expect(root).not.toHaveClass(/dark/);
});

test('without a choice, the theme follows the device', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('the page never shows the wrong theme while it loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  // Without its scripts, the app cannot start. Only public/theme-init.js runs.
  await page.route('**/assets/*.js', (route) => route.abort());

  await page.goto('/');

  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('a second tab takes over a new setting, and does not undo it', async ({ page, context }) => {
  const secondPage = await context.newPage();
  await secondPage.goto('/dashboard/settings');
  await page.goto('/dashboard/settings');

  await page.getByRole('radio', { name: 'Dark' }).click();

  await expect(secondPage.locator('html')).toHaveClass(/dark/);
  await expect(secondPage.getByRole('radio', { name: 'Dark' })).toBeChecked();
});

test('the settings work even when the browser cannot save them', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });
  await page.goto('/dashboard/settings');

  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Restore defaults' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Restore defaults' }).click();

  await expect(page.getByText('The default settings are back')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Same as device' })).toBeChecked();
});
