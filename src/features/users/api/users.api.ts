import { apiClient, noContent } from '@/lib/api/client';

import { userPageSchema, userSchema } from '../schemas/user.schema';
import type { NewUser, User, UserChanges, UserListParams, UserPage } from '../types/user.types';

export function fetchUsers(params: UserListParams, signal?: AbortSignal): Promise<UserPage> {
  return apiClient.get('/users', { params: { ...params }, schema: userPageSchema, signal });
}

export function fetchUser(userId: string, signal?: AbortSignal): Promise<User> {
  return apiClient.get(`/users/${encodeURIComponent(userId)}`, { schema: userSchema, signal });
}

export function createUser(user: NewUser): Promise<User> {
  return apiClient.post('/users', { body: user, schema: userSchema });
}

export function updateUser(userId: string, changes: UserChanges): Promise<User> {
  return apiClient.patch(`/users/${encodeURIComponent(userId)}`, {
    body: changes,
    schema: userSchema,
  });
}

/** Deletes all of the users or, when one of them cannot be deleted, none. */
export function deleteUsers(userIds: readonly string[]): Promise<void> {
  return apiClient.post('/users/bulk-delete', { body: { userIds }, schema: noContent });
}
