import { queryOptions, type QueryClient } from '@tanstack/react-query';

import { hasStatus } from '@/lib/api/errors';
import { createQueryKeys } from '@/lib/query/query-keys';

import type { UserListParams } from '../types/user.types';

import { fetchUser, fetchUsers } from './users.api';

export const userKeys = createQueryKeys('users');

export function usersQueryOptions(params: UserListParams) {
  return queryOptions({
    queryKey: userKeys.list(params),
    queryFn: ({ signal }) => fetchUsers(params, signal),
    // Keeps the current rows on screen while the next page or filter loads. An empty list is not
    // worth keeping: its explanation would be wrong for the next one.
    placeholderData: (previousPage) => (previousPage?.items.length ? previousPage : undefined),
  });
}

export function userQueryOptions(userId: string) {
  return queryOptions({
    queryKey: userKeys.detail(userId),
    queryFn: ({ signal }) => fetchUser(userId, signal),
  });
}

/** Call it when a change fails. Most refusals mean that someone else was faster, for example with a new role. */
export function refreshAfterRefusal(client: QueryClient, error: Error): void {
  if (hasStatus(error, 403) || hasStatus(error, 409)) {
    void client.invalidateQueries({ queryKey: userKeys.all });
  }
  // This user is gone. Asking for them again would put an error in place of the page behind the form.
  if (hasStatus(error, 404)) void client.invalidateQueries({ queryKey: userKeys.lists });
}
