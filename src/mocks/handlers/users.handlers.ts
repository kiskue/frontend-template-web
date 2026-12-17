import { http, HttpResponse } from 'msw/http';

import type { AuditAction, AuditEntry } from '@/features/audit-log';
import type { User, UserChanges } from '@/features/users';
import { canChangeAccess, canEditUser, canManageRole } from '@/lib/permissions';

import { recordEvent } from '../audit-log';
import { createId } from '../createId';
import type { HandlerOptions } from '../handler.types';
import { paginate } from '../paginate';
import { forbidden, problem } from '../problem';
import { requireUser } from '../session';

type NewUserBody = Pick<
  User,
  'name' | 'email' | 'role' | 'startDate' | 'accessExpiresOn' | 'notes'
> & { isInvitationSent: boolean };

function filterUsers(users: readonly User[], params: URLSearchParams): User[] {
  const search = params.get('search')?.toLowerCase() ?? '';
  const role = params.get('role');
  const status = params.get('status');

  return users.filter(
    (user) =>
      (user.name.toLowerCase().includes(search) || user.email.includes(search)) &&
      (role === null || user.role === role) &&
      (status === null || user.status === status),
  );
}

function sortUsers(users: readonly User[], params: URLSearchParams): User[] {
  const sort = (params.get('sort') ?? 'createdAt') as keyof User; // The app validates the name.
  const direction = params.get('order') === 'asc' ? 1 : -1;
  // Whoever was never active comes before everyone else. An access without an end comes last.
  const missingValue = sort === 'accessExpiresOn' ? '9999-12-31' : '';

  return [...users].sort(
    (first, second) =>
      direction * (first[sort] ?? missingValue).localeCompare(second[sort] ?? missingValue),
  );
}

const ACCESS_FIELDS = ['role', 'status', 'accessExpiresOn'] as const;

/** The fields whose values are in the audit log: they decide who can sign in, and as what. */
const LOGGED_FIELDS: readonly string[] = [...ACCESS_FIELDS, 'email'];

/** A new role and a suspension have an entry of their own, so that nobody overlooks them. */
function getUpdateAction(field: keyof User, user: User, updatedUser: User): AuditAction {
  if (field === 'role') return 'role_changed';

  const isSuspension = user.status !== 'suspended' && updatedUser.status === 'suspended';
  const isPartOfSuspension = isSuspension && (field === 'status' || field === 'suspensionReason');

  return isPartOfSuspension ? 'user_suspended' : 'user_updated';
}

function getUpdateEvents(user: User, updatedUser: User) {
  const changesByAction = new Map<AuditAction, AuditEntry['changes']>();

  for (const field of Object.keys(updatedUser) as (keyof User)[]) {
    if (updatedUser[field] === user[field]) continue;
    const action = getUpdateAction(field, user, updatedUser);
    const change = { field, from: user[field], to: updatedUser[field] };
    const changes = changesByAction.get(action) ?? [];
    changesByAction.set(action, LOGGED_FIELDS.includes(field) ? [...changes, change] : changes);
  }

  return [...changesByAction].map(([action, changes]) => ({ action, changes }));
}

/** Returns the reason why `actor` cannot save a change, or null when they can. */
function refuseUpdate(actor: User, user: User, updatedUser: User) {
  if (!canEditUser(actor, user)) return forbidden();
  if (ACCESS_FIELDS.every((field) => updatedUser[field] === user[field])) return null;
  if (!canChangeAccess(actor, user)) {
    return problem(409, {
      code: 'cannot_change_own_access',
      detail: 'You cannot change your own access. Ask another administrator.',
    });
  }

  return canManageRole(actor.role, updatedUser.role) ? null : forbidden();
}

export function createUsersHandlers({ baseUrl, database }: HandlerOptions) {
  function isEmailTaken(email: string, exceptUserId?: string) {
    return database
      .read()
      .users.some((user) => user.email === email.toLowerCase() && user.id !== exceptUserId);
  }

  function emailTaken() {
    return problem(422, {
      code: 'email_taken',
      detail: 'Some values are not valid.',
      errors: { email: ['Another user already has this email address'] },
    });
  }

  function userNotFound() {
    return problem(404, { code: 'user_not_found', detail: 'This user does not exist.' });
  }

  return [
    http.get(`${baseUrl}/users`, ({ request }) => {
      requireUser(database, 'users:manage');
      const { searchParams } = new URL(request.url);
      const matches = sortUsers(filterUsers(database.read().users, searchParams), searchParams);

      return HttpResponse.json(paginate(matches, searchParams));
    }),

    http.get<{ userId: string }>(`${baseUrl}/users/:userId`, ({ params }) => {
      requireUser(database, 'users:manage');
      const user = database.read().users.find(({ id }) => id === params.userId);

      return user ? HttpResponse.json(user) : userNotFound();
    }),

    http.post<never, NewUserBody>(`${baseUrl}/users`, async ({ request }) => {
      const actor = requireUser(database, 'users:manage');
      const { isInvitationSent, ...newUser } = await request.json();
      const changes = [{ field: 'role', from: null, to: newUser.role }];
      if (!canManageRole(actor.role, newUser.role)) {
        recordEvent(database, { action: 'user_added', actor, outcome: 'denied', changes });
        return forbidden();
      }
      if (isEmailTaken(newUser.email)) return emailTaken();

      const user: User = {
        ...newUser,
        id: createId('usr'),
        email: newUser.email.toLowerCase(),
        status: isInvitationSent ? 'invited' : 'active',
        suspensionReason: null,
        createdAt: new Date().toISOString(),
        lastActiveAt: null,
      };
      database.write({ users: [...database.read().users, user] });
      recordEvent(database, { action: 'user_added', actor, target: user, changes });

      return HttpResponse.json(user, { status: 201 });
    }),

    http.patch<{ userId: string }, UserChanges>(
      `${baseUrl}/users/:userId`,
      async ({ params, request }) => {
        const actor = requireUser(database, 'users:manage');
        const changes = await request.json();
        const { users } = database.read();
        const user = users.find(({ id }) => id === params.userId);
        if (!user) return userNotFound();

        const updatedUser = {
          ...user,
          ...changes,
          email: (changes.email ?? user.email).toLowerCase(),
          // A request can contain any field. These three belong to the server.
          id: user.id,
          createdAt: user.createdAt,
          lastActiveAt: user.lastActiveAt,
        };
        const events = getUpdateEvents(user, updatedUser);
        const refusal = refuseUpdate(actor, user, updatedUser);
        if (refusal) {
          const refusedEvents =
            events.length > 0 ? events : [{ action: 'forbidden_request' as const }];
          for (const event of refusedEvents) {
            recordEvent(database, { ...event, actor, target: user, outcome: 'denied' });
          }
          return refusal;
        }
        if (isEmailTaken(updatedUser.email, user.id)) return emailTaken();

        database.write({ users: users.map((item) => (item === user ? updatedUser : item)) });
        for (const event of events) recordEvent(database, { ...event, actor, target: updatedUser });

        return HttpResponse.json(updatedUser);
      },
    ),

    http.post<never, { userIds: string[] }>(`${baseUrl}/users/bulk-delete`, async ({ request }) => {
      const actor = requireUser(database, 'users:manage');
      const { userIds } = await request.json();
      const { users } = database.read();
      const selectedUsers = users.filter(({ id }) => userIds.includes(id));
      const protectedUsers = selectedUsers.filter((user) => !canChangeAccess(actor, user));
      for (const target of protectedUsers) {
        recordEvent(database, { action: 'user_deleted', actor, target, outcome: 'denied' });
      }

      if (userIds.includes(actor.id)) {
        return problem(409, {
          code: 'cannot_delete_self',
          detail: 'You cannot delete your own account.',
        });
      }
      if (protectedUsers.length > 0) return forbidden();

      database.write({ users: users.filter((user) => !selectedUsers.includes(user)) });
      for (const target of selectedUsers) {
        recordEvent(database, { action: 'user_deleted', actor, target });
      }

      return new HttpResponse(null, { status: 204 });
    }),
  ];
}
