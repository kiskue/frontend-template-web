import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError, hasStatus } from '@/lib/api/errors';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Set this when a 401 is an expected answer, such as a wrong password. */
      isUnauthorizedExpected?: boolean;
    };
  }
}

interface QueryClientOptions {
  /** Called when the API rejects the session. */
  onUnauthorized?: () => void;
  /** Called when the API knows who is asking, but does not allow it. */
  onForbidden?: () => void;
  /** Called when data that is already on screen could not be refreshed. */
  onBackgroundError?: (error: Error) => void;
}

const MAX_RETRIES = 2;
/** Client errors that can succeed when they are repeated: request timeout and too many requests. */
const RETRYABLE_CLIENT_ERRORS = [408, 429];

/** Retries what may be temporary. Repeating a 404 or an unexpected response only wastes time. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  if (failureCount >= MAX_RETRIES || !(error instanceof ApiError)) return false;
  if (error.kind === 'invalid-response') return false;
  if (error.status === undefined) return true;

  return error.status >= 500 || RETRYABLE_CLIENT_ERRORS.includes(error.status);
}

export function createQueryClient({
  onUnauthorized,
  onForbidden,
  onBackgroundError,
}: QueryClientOptions = {}): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (hasStatus(error, 403)) onForbidden?.();
        if (hasStatus(error, 401)) {
          onUnauthorized?.();
        } else if (query.state.data !== undefined && query.isActive()) {
          // Without data the screen shows the error itself. Here the old data stays visible.
          onBackgroundError?.(error);
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (hasStatus(error, 403)) onForbidden?.();
        if (hasStatus(error, 401) && !mutation.meta?.isUnauthorizedExpected) onUnauthorized?.();
      },
    }),
    defaultOptions: {
      queries: {
        // Long enough to share data between components, short enough to stay current.
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetry,
        // By default, requests wait in silence while the device is offline, and changes are sent
        // later, when nobody expects them anymore. Here they fail, and people read the reason.
        networkMode: 'always',
        // This mode would otherwise turn it off.
        refetchOnReconnect: true,
      },
      // A repeated mutation could create a record twice.
      mutations: { retry: false, networkMode: 'always' },
    },
  });
}
