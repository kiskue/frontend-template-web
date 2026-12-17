import { useMutation, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getErrorMessage } from '@/lib/api/errors';
import { getRoleLabel, type UserRole } from '@/lib/permissions';

import { updateUser } from '../api/users.api';
import { userKeys } from '../api/users.queries';
import type { User, UserPage } from '../types/user.types';

const CHANGE_ROLE_KEY = ['users', 'change-role'];

interface RoleChange {
  /** The user as they were before the change. */
  user: User;
  role: UserRole;
}

function setCachedRole(client: QueryClient, userId: string, role: UserRole) {
  client.setQueriesData<UserPage>({ queryKey: userKeys.lists }, (page) =>
    page
      ? {
          ...page,
          items: page.items.map((user) => (user.id === userId ? { ...user, role } : user)),
        }
      : page,
  );
  client.setQueryData<User>(userKeys.detail(userId), (user) => (user ? { ...user, role } : user));
}

/**
 * Changes a role and shows the result before the server has answered. That is safe here, because a
 * rejection is rare and the old value is easy to bring back.
 */
export function useChangeUserRole() {
  return useMutation({
    mutationKey: CHANGE_ROLE_KEY,
    mutationFn: ({ user, role }: RoleChange) => updateUser(user.id, { role }),
    // Several changes in a row are sent one after the other, in the right order.
    scope: { id: 'change-role' },
    onMutate: async ({ user, role }, { client }) => {
      // A request that is still running would replace the new role with the old one.
      await client.cancelQueries({ queryKey: userKeys.all });
      setCachedRole(client, user.id, role);
    },
    onSuccess: (user) => {
      // Screen readers say nothing about a cell that changes.
      toast.success(`The role of ${user.name} is now ${getRoleLabel(user.role)}`);
    },
    onError: (error, { user }, _onMutateResult, { client }) => {
      // Takes back this one change. Others that are still on their way keep their effect.
      setCachedRole(client, user.id, user.role);
      toast.error('The role was not changed', { description: getErrorMessage(error) });
    },
    onSettled: (_user, _error, _change, _onMutateResult, { client }) => {
      // Only the last of several changes refreshes the lists. The others would show old roles.
      if (client.isMutating({ mutationKey: CHANGE_ROLE_KEY }) > 1) return;

      return client.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}
