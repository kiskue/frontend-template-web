import { DEMO_RESET_TOKEN } from '@/constants/demo-accounts';

import { expect, test } from './support/test';

test.use({ isSignedIn: false });

test('a visitor signs in, lands on the page they wanted and signs out again', async ({ page }) => {
  await page.goto('/dashboard/users?role=admin');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  await page.getByLabel('Email address').fill('superadmin@example.com');
  await page.getByLabel('Password', { exact: true }).fill('any password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL('/dashboard/users?role=admin');
  await expect(page.getByText('Showing 1 to 2 of 2')).toBeVisible();

  await page.getByRole('button', { name: 'account menu for Dana Whitfield' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('someone who forgot the password gets a link and chooses a new one', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  // The page before has a field with the same name.
  await expect(page.getByRole('heading', { name: 'Forgot your password?' })).toBeVisible();
  await page.getByLabel('Email address').fill('superadmin@example.com');
  await page.getByRole('button', { name: 'Send link' }).click();
  await expect(page.getByText('account for superadmin@example.com')).toBeVisible();

  // This is the link in the email.
  await page.goto(`/reset-password#${DEMO_RESET_TOKEN}`);
  // Must not replace the part of the address that contains the token.
  await page.getByRole('link', { name: 'Skip to main content' }).press('Enter');
  await page.getByLabel('New password', { exact: true }).fill('correct horse battery');
  await page.getByLabel('Repeat password', { exact: true }).fill('correct horse battery');
  await page.getByRole('button', { name: 'Save password' }).click();

  await expect(page.getByText('Your new password is saved')).toBeVisible();
  await expect(page).toHaveURL('/login?reason=password-changed');
});

test('a new person registers and corrects what was wrong', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email address').fill('superadmin@example.com');
  await page.getByLabel('Password', { exact: true }).fill('correct horse battery');
  await page.getByLabel('Repeat password', { exact: true }).fill('correct horse');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByLabel('Repeat password', { exact: true })).toHaveAccessibleDescription(
    'The passwords do not match',
  );

  await page.getByLabel('Repeat password', { exact: true }).fill('correct horse battery');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Email address')).toHaveAccessibleDescription(
    'There is already an account with this email address',
  );

  await page.getByLabel('Email address').fill('ada@example.com');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('button', { name: 'account menu for Ada Lovelace' })).toBeVisible();
});
