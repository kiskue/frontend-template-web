import { noop, queryOptions, type Query, type QueryClient } from '@tanstack/react-query';

import type { Session } from '../types/auth.types';

import { authService } from './auth.api';

/** The session is server state: the server decides whether it exists, so it lives in the cache. */
export const sessionQueryOptions = queryOptions({
  queryKey: ['auth', 'session'],
  queryFn: async ({ client, queryKey, signal }) => {
    const session = await authService.getSession(signal);
    const previousSession = client.getQueryData<Session | null>(queryKey);

    // The session can end in another tab, or someone else can sign in there.
    if (previousSession && previousSession.user.id !== session?.user.id) {
      forgetPreviousPerson(client);
    }

    return session;
  },
  // Every page behind the sign-in needs it, so it stays even when no component is using it.
  gcTime: Infinity,
});

/** Empties the cache except for the session, and loads again what the open page needs. */
function forgetPreviousPerson(client: QueryClient): void {
  const isPersonal = ({ queryKey }: Query) => queryKey[0] !== sessionQueryOptions.queryKey[0];
  // A reset cancels all requests and only repeats those of components. A route that is still waiting
  // for its data would show the cancellation as an error, so its request starts again as well.
  const awaitedByRoutes = client
    .getQueryCache()
    .findAll({ type: 'inactive', fetchStatus: 'fetching', predicate: isPersonal });

  void client.resetQueries({ predicate: isPersonal });
  for (const query of awaitedByRoutes) query.fetch().catch(noop);
}

/** Returns the session, or null when nobody is signed in. Asks the server only the first time. */
export function loadSession(queryClient: QueryClient): Promise<Session | null> {
  return queryClient.query({ ...sessionQueryOptions, staleTime: 'static' });
}

/** Asks the server again who is signed in, and with which role. */
export function refreshSession(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: sessionQueryOptions.queryKey });
}

/** Signs someone in. Whatever is still in the cache was loaded for the person before. */
export function startSession(queryClient: QueryClient, session: Session): void {
  queryClient.clear();
  queryClient.setQueryData(sessionQueryOptions.queryKey, session);
}

/**
 * Signs someone out, and forgets everything that was loaded for them as soon as the page is gone.
 * In the other order, the page would load its data again and the server would refuse it.
 */
export async function endSession(
  queryClient: QueryClient,
  leavePage: () => Promise<void>,
): Promise<void> {
  queryClient.setQueryData(sessionQueryOptions.queryKey, null);
  await leavePage();
  queryClient.clear();
  queryClient.setQueryData(sessionQueryOptions.queryKey, null);
}

/** Shows a new name or email address of the signed-in person without another request. */
export function updateSessionUser(
  queryClient: QueryClient,
  { id, name, email, role }: Session['user'],
): void {
  queryClient.setQueryData(sessionQueryOptions.queryKey, (session) =>
    session?.user.id === id ? { ...session, user: { id, name, email, role } } : session,
  );
}
