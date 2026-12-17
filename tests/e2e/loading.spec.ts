import { http } from 'msw/http';

import { createDeferred } from '@tests/support/deferred';

import { apiBaseUrl, expect, test } from './support/test';

test('the code of a page does not wait until the server has said who is signed in', async ({
  page,
  network,
}) => {
  const answer = createDeferred();
  network.use(http.get(`${apiBaseUrl}/auth/session`, () => answer.promise));
  const pageCode = page.waitForRequest(/\/assets\/settings-.+\.js$/);

  await page.goto('/dashboard/settings');
  await pageCode;
  answer.resolve();

  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test('nothing on the dashboard moves when the figures arrive', async ({ page, network }) => {
  const answer = createDeferred();
  network.use(http.get(`${apiBaseUrl}/dashboard/summary`, () => answer.promise));
  const lastCard = page.getByRole('heading', { name: 'Recent activity' });
  const getTop = async () => (await lastCard.boundingBox())?.y ?? NaN;

  await page.goto('/dashboard');
  await expect(lastCard).toBeVisible();
  const topBefore = await getTop();
  answer.resolve();
  await expect(page.getByText(/^Updated/)).toBeVisible();

  // Half a pixel is the tolerance.
  expect(await getTop()).toBeCloseTo(topBefore, 0);
});

test('the font is loaded together with the code, and only once', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.endsWith('.woff2')) fonts.push(pathname);
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  // A second request would mean that the link in index.html does not fit the style sheet, or that a
  // header such as "Vary: Origin" keeps Safari from using it.
  const earlyFont = await page.locator('link[rel="preload"][as="font"]').getAttribute('href');
  expect(fonts).toEqual([earlyFont]);
});
