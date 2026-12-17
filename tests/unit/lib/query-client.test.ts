import { onlineManager, QueryObserver } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, createHttpError } from '@/lib/api/errors';
import { createQueryClient, shouldRetry } from '@/lib/query/query-client';
import { createQueryKeys } from '@/lib/query/query-keys';

const unauthorizedError = createHttpError(401, undefined);
const networkError = new ApiError({ kind: 'network', message: 'Offline' });

describe('shouldRetry', () => {
  it.each([
    ['a lost connection', networkError, true],
    ['a server failure', createHttpError(503, undefined), true],
    ['too many requests', createHttpError(429, undefined), true],
    ['a missing item', createHttpError(404, undefined), false],
    ['an unexpected body', new ApiError({ kind: 'invalid-response', message: '' }), false],
    ['a bug in the app', new TypeError('x is undefined'), false],
  ])('decides about %s', (_case, error, isRetried) => {
    expect(shouldRetry(0, error)).toBe(isRetried);
  });

  it('stops after two retries', () => {
    expect(shouldRetry(1, networkError)).toBe(true);
    expect(shouldRetry(2, networkError)).toBe(false);
  });
});

describe('createQueryClient', () => {
  it('reports a rejected session from a query', async () => {
    const onUnauthorized = vi.fn();
    const queryClient = createQueryClient({ onUnauthorized });

    const request = queryClient.query({
      queryKey: ['users'],
      queryFn: () => Promise.reject(unauthorizedError),
    });

    await expect(request).rejects.toBe(unauthorizedError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it.each([
    ['reports', undefined, 1],
    ['ignores', { isUnauthorizedExpected: true }, 0],
  ])('%s a 401 from a mutation with meta %o', async (_verb, meta, callCount) => {
    const onUnauthorized = vi.fn();
    const queryClient = createQueryClient({ onUnauthorized });
    const mutation = queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => Promise.reject(unauthorizedError), meta });

    await expect(mutation.execute(undefined)).rejects.toBe(unauthorizedError);
    expect(onUnauthorized).toHaveBeenCalledTimes(callCount);
  });

  it('reports a failed refresh only when there is old data on screen', async () => {
    const onBackgroundError = vi.fn();
    const queryClient = createQueryClient({ onBackgroundError });
    const query = {
      queryKey: ['users'],
      queryFn: () => Promise.reject(networkError),
      retry: false,
    };

    await expect(queryClient.query(query)).rejects.toBe(networkError);
    expect(onBackgroundError).not.toHaveBeenCalled();

    // Pointing at a link refreshes data that nobody is looking at.
    queryClient.setQueryData(['users'], [], { updatedAt: 0 });
    await expect(queryClient.query(query)).rejects.toBe(networkError);
    expect(onBackgroundError).not.toHaveBeenCalled();

    const stopObserving = new QueryObserver(queryClient, query).subscribe(() => undefined);
    await vi.waitFor(() => expect(onBackgroundError).toHaveBeenCalledExactlyOnceWith(networkError));
    stopObserving();
  });
});

describe('without a connection', () => {
  beforeEach(() => onlineManager.setOnline(false));
  afterEach(() => onlineManager.setOnline(true));

  const failWithoutConnection = () => Promise.reject(networkError);

  it('reports a failure instead of waiting in silence', async () => {
    const queryClient = createQueryClient();
    const mutation = queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: failWithoutConnection });
    mutation.execute(undefined).catch(() => undefined);
    const query = { queryKey: ['users'], queryFn: failWithoutConnection, retry: false };
    queryClient.query(query).catch(() => undefined);

    await vi.waitFor(() => {
      expect(mutation.state).toMatchObject({ status: 'error', isPaused: false });
      expect(queryClient.getQueryState(['users'])?.error).toBe(networkError);
    });
  });

  it('loads again as soon as the connection is back', async () => {
    const queryClient = createQueryClient();
    const queryFn = vi.fn(failWithoutConnection);
    const observer = new QueryObserver(queryClient, { queryKey: ['users'], queryFn, retry: false });
    queryClient.mount();
    const stopObserving = observer.subscribe(() => undefined);
    await vi.waitFor(() => expect(observer.getCurrentResult().isError).toBe(true));

    queryFn.mockResolvedValue('all users' as never);
    onlineManager.setOnline(true);

    await vi.waitFor(() => expect(observer.getCurrentResult().data).toBe('all users'));
    stopObserving();
    queryClient.unmount();
  });
});

describe('createQueryKeys', () => {
  it('lets an update reach one record, all lists or everything', async () => {
    const queryClient = createQueryClient();
    const keys = createQueryKeys('users');
    queryClient.setQueryData(keys.list({ page: 1 }), 'list');
    queryClient.setQueryData(keys.detail('7'), 'seven');
    queryClient.setQueryData(keys.detail('8'), 'eight');
    const getOutdated = () =>
      queryClient
        .getQueryCache()
        .getAll()
        .filter((query) => query.state.isInvalidated)
        .map((query) => query.state.data);

    await queryClient.invalidateQueries({ queryKey: keys.lists });
    expect(getOutdated()).toEqual(['list']);

    await queryClient.invalidateQueries({ queryKey: keys.detail('7') });
    expect(getOutdated()).toEqual(['list', 'seven']);

    await queryClient.invalidateQueries({ queryKey: keys.all });
    expect(getOutdated()).toEqual(['list', 'seven', 'eight']);
  });
});
