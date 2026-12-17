import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { APP_DESCRIPTION } from '@/app/config/app-description';
import { createPublicPageHead } from '@/app/router/createPageTitle';
import { env } from '@/lib/env';
import { readHead } from '@tests/support/readHead';
import { renderApp } from '@tests/support/renderApp';

const LEFT_OUT = { robots: 'noindex', description: null, canonical: null };

describe('what search engines read', () => {
  beforeEach(() => {
    env.productionOrigin = 'https://app.example.com';
  });

  afterEach(() => {
    env.productionOrigin = null;
  });

  it.each(['/login', '/register', '/forgot-password', '/reset-password', '/not-found', '/typo'])(
    'asks them to leave out %s',
    async (path) => {
      renderApp({ path, isSignedIn: false });

      await waitFor(() => expect(readHead()).toEqual(LEFT_OUT));
    },
  );

  it.each([
    '/dashboard',
    '/dashboard/users',
    '/dashboard/users/usr_0009',
    '/dashboard/audit-log',
    '/dashboard/settings',
    '/dashboard/typo',
  ])('asks them to leave out %s, which is behind the sign-in', async (path) => {
    renderApp({ path });

    await waitFor(() => expect(readHead()).toEqual(LEFT_OUT));
  });

  it('describes the home page, and names the one address that counts', async () => {
    renderApp({ path: '/?utm_source=newsletter' });

    await waitFor(() =>
      expect(readHead()).toEqual({
        robots: null,
        description: APP_DESCRIPTION,
        canonical: 'https://app.example.com/',
      }),
    );
  });

  it('names no address as long as nobody has said where the real app is', async () => {
    env.productionOrigin = null;
    renderApp({ path: '/' });

    await waitFor(() =>
      expect(readHead()).toEqual({ robots: null, description: APP_DESCRIPTION, canonical: null }),
    );
  });

  it('gets the title, the description and the address of another public page', () => {
    const page = { title: 'Prices', description: 'What each plan costs.', path: '/prices' };

    expect(createPublicPageHead(page)).toEqual({
      meta: [
        { title: 'Prices - Test app' },
        { name: 'description', content: 'What each plan costs.' },
      ],
      links: [{ rel: 'canonical', href: 'https://app.example.com/prices' }],
    });
  });
});
