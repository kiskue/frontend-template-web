import { screen, waitFor } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { DEMO_RESET_TOKEN } from '@/constants/demo-accounts';
import { findAccessibilityProblems } from '@tests/support/accessibility';
import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

const NEW_PASSWORD = 'correct horse battery';

describe('asking for a new password', () => {
  it('starts on the sign-in page', async () => {
    const { user } = renderApp({ path: '/login', isSignedIn: false });

    await user.click(await screen.findByRole('link', { name: 'Forgot your password?' }));

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Forgot your password?',
    );
    await waitFor(() => expect(document.title).toMatch(/^Forgot your password/));
    expect(await findAccessibilityProblems(document.body)).toEqual([]);
  });

  it('does not tell whether there is an account', async () => {
    const { user } = renderApp({ path: '/forgot-password', isSignedIn: false });
    const answers: string[] = [];

    for (const email of ['superadmin@example.com', 'nobody@example.com']) {
      const field = await screen.findByLabelText('Email address');
      await user.clear(field);
      await user.type(field, email);
      await user.click(screen.getByRole('button', { name: 'Send link' }));

      await screen.findByText(new RegExp(`account for ${email}`));
      answers.push(screen.getByRole('alert').textContent.replace(email, 'EMAIL'));
    }

    expect(answers[0]).toBe(answers[1]);
  });

  it('says so when the server cannot be reached', async () => {
    const { user } = renderApp({ path: '/forgot-password', isSignedIn: false });
    server.use(http.post('/api/auth/forgot-password', () => HttpResponse.error()));

    await user.type(await screen.findByLabelText('Email address'), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: 'Send link' }));

    expect(await screen.findByText(/could not be reached/)).toBeInTheDocument();
    expect(screen.queryByText(/account for ada@example.com/)).not.toBeInTheDocument();
  });
});

describe('choosing a new password', () => {
  async function choosePassword(user: UserEvent, repetition = NEW_PASSWORD) {
    await user.type(await screen.findByLabelText('New password'), NEW_PASSWORD);
    await user.type(screen.getByLabelText('Repeat password'), repetition);
    await user.click(screen.getByRole('button', { name: 'Save password' }));
  }

  it('leads to the sign-in page, and leaves the password nowhere', async () => {
    const { user, router, queryClient } = renderApp({
      path: `/reset-password#${DEMO_RESET_TOKEN}`,
      isSignedIn: false,
    });
    const onRequest = vi.fn();
    server.use(
      http.post('/api/auth/reset-password', async ({ request }) => {
        onRequest(await request.clone().json());
      }),
    );
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Choose a new password',
    );
    expect(await findAccessibilityProblems(document.body)).toEqual([]);

    await choosePassword(user);

    expect(await screen.findByText(/^Your new password is saved/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    // The link works only once, so it should not stay in the history of the browser either.
    expect(router.history).toHaveLength(1);
    expect(onRequest).toHaveBeenCalledExactlyOnceWith({
      token: DEMO_RESET_TOKEN,
      password: NEW_PASSWORD,
    });
    expect(queryClient.getMutationCache().getAll()).toEqual([]);
  });

  it('works for someone who is still signed in, and ends that session', async () => {
    const { user, queryClient, database } = renderApp({
      path: `/reset-password#${DEMO_RESET_TOKEN}`,
    });
    await screen.findByLabelText('New password');
    queryClient.setQueryData(['private'], 'private');

    await choosePassword(user);

    expect(await screen.findByText(/^Your new password is saved/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in');
    expect(queryClient.getQueryData(['private'])).toBeUndefined();
    expect(database.read().session).toBeNull();
  });

  it('signs out whoever else is signed in here, because the link can belong to another person', async () => {
    const { user, database } = renderApp({ path: `/reset-password#${DEMO_RESET_TOKEN}` });
    // This server only ends the sessions of the person who got the link.
    server.use(
      http.post('/api/auth/reset-password', () => new HttpResponse(null, { status: 204 })),
    );

    await choosePassword(user);

    expect(await screen.findByText(/^Your new password is saved/)).toBeInTheDocument();
    expect(database.read().session).toBeNull();
  });

  it('still has its token after somebody has skipped to the content', async () => {
    // The app gets its address from the test. The link would change the one of the browser.
    window.history.replaceState(null, '', `/reset-password#${DEMO_RESET_TOKEN}`);
    const { user } = renderApp({ path: `/reset-password#${DEMO_RESET_TOKEN}`, isSignedIn: false });
    await screen.findByLabelText('New password');

    await user.click(screen.getByRole('link', { name: 'Skip to main content' }));

    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.hash).toBe(`#${DEMO_RESET_TOKEN}`);
    window.history.replaceState(null, '', '/');
  });

  it('asks again when the two passwords differ', async () => {
    const { user } = renderApp({
      path: `/reset-password#${DEMO_RESET_TOKEN}`,
      isSignedIn: false,
    });

    await choosePassword(user, 'correct horse');

    expect(screen.getByLabelText('Repeat password')).toHaveAccessibleDescription(
      'The passwords do not match',
    );
  });

  it.each([
    ['someone who is signed in', true],
    ['everyone else', false],
  ])('offers a new link to %s when the old one does not work anymore', async (_who, isSignedIn) => {
    const { user } = renderApp({ path: '/reset-password#used-before', isSignedIn });

    await choosePassword(user);

    expect(await screen.findByText(/^This link has expired/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Get a new link' }));
    expect(await screen.findByRole('button', { name: 'Send link' })).toBeInTheDocument();
  });

  it('explains an incomplete link', async () => {
    renderApp({ path: '/reset-password', isSignedIn: false });

    expect(await screen.findByText(/^This link is not complete/)).toBeInTheDocument();
    expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get a new link' })).toBeInTheDocument();
  });
});
