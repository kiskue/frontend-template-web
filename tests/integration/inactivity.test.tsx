import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

const MINUTE_MS = 60_000;

/** Admins have 15 minutes in the mock API, everyone else 30. */
async function openSettings(role: 'admin' | 'viewer' = 'admin') {
  const view = renderApp({ path: '/dashboard/settings', role });
  await screen.findByRole('heading', { name: 'Settings' });

  return view;
}

async function waitMinutes(minutes: number) {
  await vi.advanceTimersByTimeAsync(minutes * MINUTE_MS);
}

function queryWarning() {
  return screen.queryByRole('alertdialog', { name: 'Are you still there?' });
}

describe('someone who leaves the app alone', () => {
  // The clock keeps running on its own, so that requests and clicks work as usual.
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('gets a warning two minutes before the end, and can stay', async () => {
    const { user } = await openSettings();

    await waitMinutes(12.9);
    expect(queryWarning()).not.toBeInTheDocument();
    await waitMinutes(0.2);
    expect(queryWarning()).toHaveAccessibleDescription(/You will be signed out in 1:5\d/);
    expect(screen.getByRole('button', { name: 'Stay signed in' })).toHaveFocus();
    await waitMinutes(1);
    expect(queryWarning()).toHaveAccessibleDescription(/You will be signed out in 0:5\d/);

    await user.keyboard('{Enter}');
    await waitFor(() => expect(queryWarning()).not.toBeInTheDocument());
    await waitMinutes(12.9);
    expect(queryWarning()).not.toBeInTheDocument();
    await waitMinutes(0.2);
    expect(queryWarning()).toBeInTheDocument();
  });

  it('is signed out at the end, and learns why', async () => {
    const { router, queryClient, database } = await openSettings();
    queryClient.setQueryData(['private'], 'private');

    await waitMinutes(15.1);

    expect(await screen.findByText(/^You were signed out because/)).toBeInTheDocument();
    expect(router.state.location.search).toEqual({
      reason: 'inactive',
      redirect: '/dashboard/settings',
    });
    expect(queryWarning()).not.toBeInTheDocument();
    expect(queryClient.getQueryData(['private'])).toBeUndefined();
    await waitFor(() => expect(database.read().session).toBeNull());
  });

  it('has more time without the rights of an admin', async () => {
    await openSettings('viewer');

    await waitMinutes(27.9);
    expect(queryWarning()).not.toBeInTheDocument();
    await waitMinutes(0.2);
    expect(queryWarning()).toBeInTheDocument();
  });

  it('disappears from the screen even when the server cannot be reached', async () => {
    const { queryClient } = await openSettings();
    server.use(http.post('/api/auth/logout', () => HttpResponse.error()));
    queryClient.setQueryData(['private'], 'private');

    await waitMinutes(15.1);

    expect(await screen.findByText(/^You were signed out because/)).toBeInTheDocument();
    expect(queryClient.getQueryData(['private'])).toBeUndefined();
  });

  it('is signed out after standby, and no click brings the session back', async () => {
    await openSettings();

    // Timers stand still in standby. Afterwards, the first click can be faster than they are.
    vi.setSystemTime(Date.now() + 180 * MINUTE_MS);
    fireEvent.pointerDown(document.body);

    expect(await screen.findByText(/^You were signed out because/)).toBeInTheDocument();
  });

  it('is signed out when the tab comes back to the front too late', async () => {
    await openSettings();

    vi.setSystemTime(Date.now() + 180 * MINUTE_MS);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(await screen.findByText(/^You were signed out because/)).toBeInTheDocument();
  });
});

describe('someone who uses the app', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it.each([
    ['a key', () => fireEvent.keyDown(document.body, { key: 'a' })],
    ['a click', () => fireEvent.pointerDown(document.body)],
    ['the mouse wheel', () => fireEvent.wheel(document.body)],
  ])('is not disturbed after %s', async (_name, use) => {
    await openSettings();

    await waitMinutes(10);
    use();
    await waitMinutes(12.9);
    expect(queryWarning()).not.toBeInTheDocument();
    await waitMinutes(0.2);
    expect(queryWarning()).toBeInTheDocument();
  });

  it('is not disturbed while working in another tab', async () => {
    await openSettings();
    await waitMinutes(13.1);
    expect(queryWarning()).toBeInTheDocument();

    localStorage.setItem(STORAGE_KEYS.lastActivity, String(Date.now()));

    await waitFor(() => expect(queryWarning()).not.toBeInTheDocument());
  });

  it('never sees a warning when the server sets no limit', async () => {
    const user = { id: 'usr_1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'viewer' };
    renderApp({ path: '/dashboard/settings' });
    server.use(http.get('/api/auth/session', () => HttpResponse.json({ user })));
    await screen.findByRole('button', { name: /account menu for Ada Lovelace/ });

    await waitMinutes(8 * 60);

    expect(queryWarning()).not.toBeInTheDocument();
  });
});
