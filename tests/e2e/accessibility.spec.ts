import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './support/test';

const WCAG_2_2_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const PAGES = [
  { path: '/', heading: /./ },
  { path: '/dashboard', heading: 'Dashboard' },
  { path: '/dashboard/users', heading: 'Users' },
  { path: '/dashboard/users/usr_0009', heading: 'Sofia Marchetti' },
  { path: '/dashboard/audit-log', heading: 'Audit log' },
  { path: '/dashboard/settings', heading: 'Settings' },
];

async function expectNoAccessibilityProblems(page: Page, selector = 'html') {
  // While something fades in, its colors are paler than the ones that people read.
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);

  const { violations } = await new AxeBuilder({ page })
    .include(selector)
    .withTags(WCAG_2_2_AA)
    // Otherwise axe adds up its results in an empty second page, which sometimes never answers in
    // Firefox. This way, it skips frames from other sites. The app has none.
    .setLegacyMode()
    .analyze();

  expect(violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`))).toEqual(
    [],
  );
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`in the ${colorScheme} theme`, () => {
    test.use({ colorScheme });

    for (const { path, heading } of PAGES) {
      test(`${path} has no known problems`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);

        await expectNoAccessibilityProblems(page);
      });
    }

    test('a dialog with errors has no known problems', async ({ page }) => {
      await page.goto('/dashboard/users');
      await page.getByRole('button', { name: 'Add user' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Add user' }).click();
      await expect(page.getByText('Enter an email address')).toBeVisible();

      await expectNoAccessibilityProblems(page);
    });

    test('the warning about inactivity has no known problems', async ({ page }) => {
      await page.clock.install();
      await page.goto('/dashboard/settings');
      await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
      await page.clock.fastForward('13:30');
      await expect(page.getByRole('alertdialog')).toBeVisible();

      await expectNoAccessibilityProblems(page, '[role="alertdialog"]');
    });

    test('an open menu has no known problems', async ({ page }) => {
      await page.goto('/dashboard/users');
      await page.getByRole('button', { name: 'Actions for Priya Nair' }).click();
      await expect(page.getByRole('menu')).toBeVisible();

      // Only the menu: the page behind it is out of reach until the menu closes.
      await expectNoAccessibilityProblems(page, '[role="menu"]');

      // The focus changes the colors of an entry, and the last one is red.
      await page.keyboard.press('End');
      await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
      await expectNoAccessibilityProblems(page, '[role="menu"]');
    });

    test.describe('without the permission', () => {
      test.use({ role: 'editor' });

      test('a page that is off limits has no known problems', async ({ page }) => {
        await page.goto('/dashboard/users');
        await expect(page.getByRole('heading', { level: 1, name: 'No access' })).toBeAttached();

        await expectNoAccessibilityProblems(page);
      });
    });

    test.describe('for visitors', () => {
      test.use({ isSignedIn: false });

      for (const path of ['/login', '/register', '/forgot-password', '/reset-password#token']) {
        test(`${path} has no known problems, with errors as well`, async ({ page }) => {
          await page.goto(path);
          await page.locator('form').getByRole('button').last().click();
          await expect(page.locator('form [data-slot="field-error"]').first()).toBeVisible();

          await expectNoAccessibilityProblems(page);
        });
      }
    });
  });
}

test('the contrast themes of Windows show where the focus is', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/dashboard');
  const button = page.getByRole('button', { name: 'Refresh' });

  await button.focus();

  await expect(button).toHaveCSS('outline-style', 'solid');
});

test('the header never covers the element with the focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones rarely have a keyboard.');
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.goto('/dashboard/users');
  await page.getByLabel('Rows per page').focus();
  const getDistance = () =>
    page.evaluate(() => {
      const header = document.querySelector('header')?.getBoundingClientRect();
      const focus = document.activeElement?.getBoundingClientRect();

      return (focus?.top ?? 0) - (header?.bottom ?? 0);
    });

  for (let step = 0; step < 30; step += 1) {
    await page.keyboard.press('Shift+Tab');
    // Safari moves the focus first, and scrolls a moment later.
    await expect.poll(getDistance).toBeGreaterThanOrEqual(0);
  }
});

test('a user can be added with the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones rarely have a keyboard.');
  await page.goto('/dashboard/users');
  const addButton = page.getByRole('button', { name: 'Add user' });
  await addButton.focus();

  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Full name')).toBeFocused();
  await page.keyboard.type('Ada Lovelace');
  await page.keyboard.press('Tab');
  await page.keyboard.type('ada@example.com');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option', { name: 'Viewer' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('option', { name: 'Editor' })).toBeFocused();
  await page.keyboard.press('Enter');
  const role = page.getByLabel('Role', { exact: true });
  await expect(role).toHaveText('Editor');
  // The focus comes back when the list has closed. Until then, a key would open the list again.
  await expect(role).toBeFocused();
  await page.getByLabel('Email address').press('Enter');

  await expect(page.getByText('Ada Lovelace was added')).toBeVisible();
  await expect(addButton).toBeFocused();
});
