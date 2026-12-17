import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { userEvent, type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { DEMO_ACCOUNTS } from '@/constants/demo-accounts';
import { LoginForm } from '@/features/auth';
import { createQueryClient } from '@/lib/query/query-client';
import type { MockDatabase } from '@/mocks/database';
import { startSession } from '@/mocks/session';
import { createDeferred } from '@tests/support/deferred';
import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

async function signIn(user: UserEvent, email: string) {
  await user.type(await screen.findByLabelText('Email address'), email);
  await user.type(screen.getByLabelText('Password'), 'any password');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

function signInSomewhereElse(database: MockDatabase, name: string) {
  const person = database.read().users.find((user) => user.name === name);
  if (!person) throw new Error('The sample data has changed');

  startSession(database, person, false);
}

/** This happens by itself when someone returns to the tab. */
function askForSessionAgain(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ['auth'] });
}

describe('signing in', () => {
  it('asks for both values before it contacts the server', async () => {
    const { user } = renderApp({ path: '/login', isSignedIn: false });

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(screen.getByLabelText('Email address')).toHaveAccessibleDescription(
      'Enter an email address',
    );
    expect(screen.getByLabelText('Password')).toBeInvalid();
  });

  it('leads to the page that was asked for, filters included', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users?role=admin', isSignedIn: false });

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    await signIn(user, 'superadmin@example.com');

    expect(await screen.findByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(router.state.location.href).toBe('/dashboard/users?role=admin');
  });

  it('ignores an address of another site', async () => {
    const { user, router } = renderApp({
      path: `/login?redirect=${encodeURIComponent('//evil.example/dashboard')}`,
      isSignedIn: false,
    });

    await signIn(user, 'superadmin@example.com');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(router.state.location.href).toBe('/dashboard');
  });

  it.each([
    ['nobody@example.com', 'The email address or the password is wrong.'],
    ['callum.fraser@example.com', 'This account is suspended. Ask an administrator for help.'],
  ])('explains why %s cannot sign in', async (email, message) => {
    const { user, router } = renderApp({ path: '/login', isSignedIn: false });

    await signIn(user, email);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(router.state.location.pathname).toBe('/login');
  });

  it('is skipped by someone who has a session', async () => {
    renderApp({ path: '/login' });

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });
});

describe('the demo accounts', () => {
  it('fill in the form for the chosen role', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={createQueryClient()}>
        <LoginForm onSignedIn={vi.fn()} demoAccounts={DEMO_ACCOUNTS} />
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Admin' }));

    expect(screen.getByLabelText('Email address')).toHaveValue('admin@example.com');
    expect(screen.getByLabelText('Password')).not.toHaveValue('');
  });
});

describe('the end of a session', () => {
  async function signOut(user: UserEvent) {
    await user.click(
      await screen.findByRole('button', { name: 'DW, account menu for Dana Whitfield' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
  }

  it('removes everything that was loaded when someone signs out', async () => {
    const { user, queryClient, database, router } = renderApp({ path: '/dashboard' });

    await signOut(user);

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.href).toBe('/login');
    expect(database.read().session).toBeNull();
    await waitFor(() =>
      expect(queryClient.getQueriesData({ queryKey: ['dashboard'] })).toEqual([]),
    );
  });

  it('is complete when the server had already ended the session', async () => {
    const { user } = renderApp({ path: '/dashboard/settings' });
    server.use(http.post('/api/auth/logout', () => new HttpResponse(null, { status: 401 })));

    await signOut(user);

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByText('You are still signed in')).not.toBeInTheDocument();
  });

  it('does not happen when the server could not do it', async () => {
    const { user, queryClient } = renderApp({ path: '/dashboard/settings' });
    server.use(http.post('/api/auth/logout', () => new HttpResponse(null, { status: 503 })));

    await signOut(user);

    expect(await screen.findByText('You are still signed in')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(queryClient.getQueryData(['auth', 'session'])).not.toBeNull();
  });

  it('returns to the same page after the server has ended the session', async () => {
    const { user, database, router } = renderApp({ path: '/dashboard/users' });
    await screen.findByRole('link', { name: 'Priya Nair' });
    database.write({ session: null });

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText(/^Your session has ended/)).toBeInTheDocument();
    await signIn(user, 'superadmin@example.com');

    expect(await screen.findByText('Showing 11 to 20 of 57')).toBeInTheDocument();
    expect(router.state.location.href).toBe('/dashboard/users?page=2');
  });

  it('is noticed on a page that needs nothing else from the server', async () => {
    const { queryClient, database, router } = renderApp({ path: '/dashboard/settings' });
    await screen.findByRole('button', { name: 'DW, account menu for Dana Whitfield' });

    database.write({ session: null });
    await askForSessionAgain(queryClient);

    expect(await screen.findByText(/^Your session has ended/)).toBeInTheDocument();
    expect(router.state.location.search).toMatchObject({ redirect: '/dashboard/settings' });
  });

  it('can overtake the answer to a sign-out', async () => {
    const { user, queryClient, database, router } = renderApp({ path: '/dashboard/settings' });
    const { promise: isAnswerAllowed, resolve: allowAnswer } = createDeferred();
    server.use(http.post('/api/auth/logout', () => isAnswerAllowed));

    await signOut(user);
    database.write({ session: null });
    await askForSessionAgain(queryClient);
    await screen.findByText(/^Your session has ended/);
    allowAnswer();

    await waitFor(() => expect(router.state.location.href).toBe('/login'));
  });

  it('does not take anyone away from a public page', async () => {
    const { user, database, router } = renderApp({ path: '/' });
    const header = within(await screen.findByRole('banner'));
    const dashboardLink = await header.findByRole('link', { name: 'Dashboard' });
    database.write({ session: null });

    // Pointing at a link already loads its page, and the server refuses the requests.
    await user.hover(dashboardLink);

    expect(await header.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    // Also changes when the app is only on its way to another page.
    expect(router.latestLocation.href).toBe('/');
  });
});

describe('the next person at the same device', () => {
  const LEFTOVER_KEY = ['users', 'list', 'of the previous person'];

  it('sees nothing that was loaded before the sign-in', async () => {
    const { user, queryClient } = renderApp({ path: '/login', isSignedIn: false });
    queryClient.setQueryData(LEFTOVER_KEY, 'private');

    await signIn(user, 'superadmin@example.com');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(queryClient.getQueryData(LEFTOVER_KEY)).toBeUndefined();
  });

  it('sees only their own data after signing in in another tab', async () => {
    const { queryClient, database } = renderApp({ path: '/dashboard/settings' });
    await screen.findByRole('button', { name: 'DW, account menu for Dana Whitfield' });
    queryClient.setQueryData(LEFTOVER_KEY, 'private');

    signInSomewhereElse(database, 'Lars Eriksen');
    await askForSessionAgain(queryClient);

    expect(
      await screen.findByRole('button', { name: 'LE, account menu for Lars Eriksen' }),
    ).toBeInTheDocument();
    expect(queryClient.getQueryData(LEFTOVER_KEY)).toBeUndefined();
  });

  it('gets the page that was still loading when the person changed', async () => {
    const { user, queryClient, database } = renderApp({ path: '/dashboard/users' });
    const link = await screen.findByRole('link', { name: 'Tomás Rivera' });
    const { promise: isAnswerAllowed, resolve: allowAnswer } = createDeferred();
    server.use(http.get('/api/users/:userId', () => isAnswerAllowed));

    signInSomewhereElse(database, 'Camille Laurent');
    await user.click(link);
    await askForSessionAgain(queryClient);
    allowAnswer();

    expect(await screen.findByRole('heading', { name: 'Tomás Rivera' })).toBeInTheDocument();
  });
});

describe('creating an account', () => {
  async function fillInRegistration(user: UserEvent, email: string) {
    await user.type(await screen.findByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email address'), email);
    await user.type(screen.getByLabelText('Password'), 'correct horse battery');
    await user.type(screen.getByLabelText('Repeat password'), 'correct horse battery');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
  }

  it('signs the new person in', async () => {
    const { user, database } = renderApp({ path: '/register', isSignedIn: false });

    await fillInRegistration(user, 'ada@example.com');

    expect(
      await screen.findByRole('button', { name: 'AL, account menu for Ada Lovelace' }),
    ).toBeInTheDocument();
    expect(database.read().users.at(-1)).toMatchObject({ email: 'ada@example.com' });
  });

  it('shows at the field that the email address is taken', async () => {
    const { user } = renderApp({ path: '/register', isSignedIn: false });

    await fillInRegistration(user, 'superadmin@example.com');

    await waitFor(() =>
      expect(screen.getByLabelText('Email address')).toHaveAccessibleDescription(
        'There is already an account with this email address',
      ),
    );
  });
});
