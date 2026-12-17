import { afterEach, describe, expect, it, vi } from 'vitest';

import { endSession, loadSession } from '@/features/auth';
import { createQueryClient } from '@/lib/query/query-client';
import { createDeferred } from '@tests/support/deferred';

const DAY_MS = 24 * 60 * 60 * 1000;
const ADA = { id: 'usr_1', name: 'Ada Lovelace', email: 'ada@example.com' };

/** Answers every request with a session of this user. */
function respondWith(user: object) {
  const onRequest = vi.fn(() => Promise.resolve(Response.json({ user })));
  vi.stubGlobal('fetch', onRequest);

  return onRequest;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('loadSession', () => {
  it('asks the server only once, however long someone stays', async () => {
    vi.useFakeTimers();
    const user = { ...ADA, role: 'admin' };
    const onRequest = respondWith(user);
    const queryClient = createQueryClient();

    await loadSession(queryClient);
    await vi.advanceTimersByTimeAsync(DAY_MS);

    expect(await loadSession(queryClient)).toEqual({ user });
    expect(onRequest).toHaveBeenCalledOnce();
  });

  it('gives someone the fewest rights when the app does not know their role', async () => {
    respondWith({ ...ADA, role: 'auditor' });

    expect(await loadSession(createQueryClient())).toEqual({ user: { ...ADA, role: 'viewer' } });
  });

  it('insists on a role, because leaving it out is a mistake of the server', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    respondWith(ADA);

    await expect(loadSession(createQueryClient())).rejects.toThrow(
      'The server sent an answer this app does not understand.',
    );
  });
});

describe('endSession', () => {
  it('waits until the page is gone, because an open page would load its data again', async () => {
    const queryClient = createQueryClient();
    queryClient.setQueryData(['users'], 'private');
    const navigation = createDeferred();

    const end = endSession(queryClient, () => navigation.promise);
    expect(await loadSession(queryClient)).toBeNull();
    expect(queryClient.getQueryData(['users'])).toBe('private');

    navigation.resolve();
    await end;
    expect(await loadSession(queryClient)).toBeNull();
    expect(queryClient.getQueryData(['users'])).toBeUndefined();
  });
});
