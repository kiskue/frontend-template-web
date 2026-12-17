import { securityHeaders } from '../../config/security-headers';

import { expect, test } from './support/test';

test('an injected script does not run', async ({ page, browserProblems }) => {
  const response = await page.goto('/');
  const headers = await response?.allHeaders();
  for (const [name, value] of Object.entries(securityHeaders)) {
    expect(headers?.[name.toLowerCase()]).toBe(value);
  }

  await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'document.title = "Injected"';
    document.body.append(script);
  });

  await expect.poll(() => browserProblems).toHaveLength(1);
  await expect(page).not.toHaveTitle('Injected');
  browserProblems.length = 0; // This one was expected.
});
