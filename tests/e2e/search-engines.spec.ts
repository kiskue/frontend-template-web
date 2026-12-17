import { APP_DESCRIPTION } from '@/app/config/app-description';

import { appName, expect, test } from './support/test';

test.use({ isSignedIn: false });

test.describe('a program that runs no JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('learns what the app is', async ({ page }) => {
    await page.goto('/');
    const title = page.locator('meta[property="og:title"]');
    const description = page.locator('meta[property="og:description"]');

    await expect(page).toHaveTitle(appName);
    await expect(title).toHaveAttribute('content', appName);
    await expect(description).toHaveAttribute('content', APP_DESCRIPTION);
  });
});

test('the first page replaces the title and the description of index.html', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await expect(page.locator('head > title')).toHaveCount(1);
  await expect(page.locator('head > meta[name="description"]')).toHaveCount(1);
});
