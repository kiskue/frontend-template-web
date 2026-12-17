import type { Locator, Page } from '@playwright/test';

import { appName, expect, test } from './support/test';

// Whoever is signed in never sees the sign-in page, because it leads them on.
const PAGES = [
  { path: '/', isSignedIn: false },
  { path: '/login', isSignedIn: false },
  { path: '/register', isSignedIn: false },
  { path: '/forgot-password', isSignedIn: false },
  { path: '/reset-password#token', isSignedIn: false },
  { path: '/dashboard', isSignedIn: true },
  { path: '/dashboard/users', isSignedIn: true },
  { path: '/dashboard/users/usr_0009', isSignedIn: true },
  { path: '/dashboard/audit-log', isSignedIn: true },
  { path: '/dashboard/settings', isSignedIn: true },
  { path: '/nowhere', isSignedIn: true },
];

const PHONE = { width: 360, height: 640 };
const PHONE_ON_ITS_SIDE = { width: 640, height: 360 };

/** Returns how many pixels lie between an element and the bar at the bottom. Below 0, it is covered. */
async function getDistanceToBar(page: Page, element: Locator) {
  const bar = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
  const box = await element.boundingBox();
  if (!bar || !box) throw new Error('The bar and the element have to be visible.');

  return bar.y - (box.y + box.height);
}

/** Returns how many pixels of the page are out of sight on the right. */
function getOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test('the navigation leads to every page and shows where you are', async ({ page }) => {
  await page.goto('/dashboard');
  const navigation = page.getByRole('navigation', { name: 'Main' });

  for (const name of ['Users', 'Settings', 'Dashboard']) {
    await navigation.getByRole('link', { name }).click();

    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(navigation.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveTitle(`${name} - ${appName}`);
    await expect(page.getByRole('main')).toBeFocused();
  }
});

test('a low window has a drawer instead of the bar, and the focus returns to its button', async ({
  page,
}) => {
  await page.setViewportSize(PHONE_ON_ITS_SIDE);
  await page.goto('/dashboard');
  const openButton = page.getByRole('button', { name: 'Open navigation' });
  await expect(openButton).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();

  await openButton.click();
  await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(openButton).toBeFocused();
});

test('the bar at the bottom covers neither the end of a page nor a message', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/dashboard/users');

  await page.getByRole('button', { name: 'Actions for Priya Nair' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete user' }).click();
  const message = page.getByRole('listitem').filter({ hasText: 'Priya Nair was deleted' });
  await expect.poll(() => getDistanceToBar(page, message)).toBeGreaterThanOrEqual(0);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const lastControls = page.getByRole('navigation', { name: 'Pagination' });
  await expect.poll(() => getDistanceToBar(page, lastControls)).toBeGreaterThanOrEqual(0);
});

test('neither of the two bars covers the element with the focus', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/dashboard/users');
  // In the middle of the list, so that the page can scroll far enough in both directions.
  const button = page.getByRole('button', { name: /^Actions for/ }).nth(4);

  await button.evaluate((element) =>
    window.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight),
  );
  expect(await getDistanceToBar(page, button)).toBeLessThan(0);
  await button.focus();
  // Safari moves the focus first, and scrolls a moment later.
  await expect.poll(() => getDistanceToBar(page, button)).toBeGreaterThanOrEqual(0);

  await button.blur();
  await button.evaluate((element) => window.scrollBy(0, element.getBoundingClientRect().top));
  // Safari leaves a part of a pixel above it.
  expect((await button.boundingBox())?.y).toBeLessThan(1);
  await button.focus();
  const header = await page.getByRole('banner').boundingBox();
  await expect
    .poll(async () => (await button.boundingBox())?.y)
    .toBeGreaterThanOrEqual(header?.height ?? Infinity);
});

test('a phone shows the way back from a page below a main one', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/dashboard/users/usr_0009');
  const breadcrumbs = page.getByRole('navigation', { name: 'Breadcrumb' });

  await breadcrumbs.getByRole('link').click();

  await expect(page.getByRole('heading', { level: 1, name: 'Users' })).toBeVisible();
  await expect(breadcrumbs.getByText('Users')).toBeVisible();
  await expect(breadcrumbs.getByRole('link')).toBeHidden();
});

test('a question fits into a page that is magnified by 400 percent', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto('/dashboard/users/usr_0009');
  await page.getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('alertdialog');

  await expect(dialog.getByRole('heading')).toBeInViewport({ ratio: 1 });
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await expect(dialog).toBeHidden();
});

test('the collapsed sidebar stays collapsed after a reload', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Small screens have no sidebar.');
  await page.goto('/dashboard');

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await page.reload();

  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await page.getByRole('link', { name: 'Users', exact: true }).hover();
  await expect(page.getByRole('tooltip')).toHaveText('Users');
});

test('the keyboard can skip the navigation', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'In Safari, a setting decides whether Tab reaches links.');
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('main')).toBeFocused();
});

test('long names and addresses never widen the page', async ({ page, database }) => {
  const longWord = 'Wolfeschlegelsteinhausenbergerdorff'.repeat(2);
  database.write({
    users: database.read().users.map((user) => ({
      ...user,
      name: longWord,
      email: `${longWord}@example.com`,
      notes: longWord,
    })),
    auditLog: database.read().auditLog.map((entry) => ({
      ...entry,
      actor: { id: 'usr_0001', name: longWord },
      target: { id: 'usr_0002', name: longWord },
      ipAddress: '2001:db8:85a3:1234:5678:8a2e:370:7334',
    })),
  });
  await page.setViewportSize({ width: 320, height: 640 });

  for (const path of [
    '/dashboard',
    '/dashboard/users',
    '/dashboard/users/usr_0009',
    '/dashboard/audit-log',
    // Ends on a page about one person, because their name is also in the dialog below.
    '/dashboard/users/usr_0009',
  ]) {
    await page.goto(path);
    await expect(page.getByText(longWord).first()).toBeVisible();

    expect(await getOverflow(page)).toBe(0);
  }

  await page.getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(longWord);
  expect(await dialog.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0);
});

for (const { path, isSignedIn } of PAGES) {
  test.describe(path, () => {
    test.use({ isSignedIn });

    test('fits on a small phone, and with text that is twice as large', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      await expect(page).toHaveURL(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
      await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);

      expect(await getOverflow(page)).toBe(0);

      // People with weak eyes choose a larger text in the settings of their phone or browser.
      await page.setViewportSize({ width: 400, height: 800 });
      await page.addStyleTag({ content: 'html { font-size: 200% }' });

      expect(await getOverflow(page)).toBe(0);
    });
  });
}
