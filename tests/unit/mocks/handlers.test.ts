import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_ACCOUNTS, DEMO_RESET_TOKEN } from '@/constants/demo-accounts';
import { fetchAuditLog } from '@/features/audit-log/api/audit-log.api';
import { authService } from '@/features/auth/api/auth.api';
import { fetchActivity } from '@/features/dashboard/api/dashboard.api';
import type { User } from '@/features/users';
import {
  createUser,
  deleteUsers,
  fetchUser,
  fetchUsers,
  updateUser,
} from '@/features/users/api/users.api';
import { userSearchSchema } from '@/features/users/schemas/user-search.schema';
import { USER_ROLES, type UserRole } from '@/lib/permissions';
import { toCalendarDate } from '@/lib/utils/formatDate';
import { createMockDatabase } from '@/mocks/database';
import { createHandlers } from '@/mocks/handlers';
import { server } from '@tests/support/server';
import { signInAs } from '@tests/support/signInAs';

const NEW_USER = {
  name: 'Ada Lovelace',
  email: 'Ada@Example.com',
  role: 'viewer',
  startDate: '2026-03-01',
  accessExpiresOn: null,
  notes: '',
  isInvitationSent: true,
} as const;

function startMockApi(role: UserRole) {
  const database = createMockDatabase();
  server.use(...createHandlers({ baseUrl: '/api', database }));
  signInAs(database, role);

  /** Returns the demo person with a role. */
  function getPerson(personRole: UserRole) {
    const { email } = DEMO_ACCOUNTS[personRole];
    const person = database.read().users.find((user) => user.email === email);
    if (!person) throw new Error(`The sample data has no ${personRole}`);

    return person;
  }

  function changePerson(personRole: UserRole, changes: Partial<User>) {
    const { id } = getPerson(personRole);
    const users = database.read().users;
    database.write({
      users: users.map((user) => (user.id === id ? { ...user, ...changes } : user)),
    });
  }

  return { database, getPerson, changePerson };
}

describe('the mock API', () => {
  beforeEach(() => {
    startMockApi('super_admin');
  });

  afterEach(() => vi.unstubAllGlobals());

  it.each(USER_ROLES)('has an account to try the role %s', async (role) => {
    const { name, email } = DEMO_ACCOUNTS[role];

    const { user } = await authService.signIn({ email, password: 'any', isRemembered: false });

    expect(user).toMatchObject({ name, role });
  });

  it('works on a page without HTTPS, such as the dev server opened on a phone', async () => {
    // Browsers only offer crypto.randomUUID() on https:// and on localhost.
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });

    const user = await createUser(NEW_USER);
    const { user: registeredUser } = await authService.register({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'a long password',
    });

    expect(user.id).toMatch(/^usr_/);
    expect(registeredUser.id).toMatch(/^usr_/);
    expect(registeredUser.id).not.toBe(user.id);
  });

  it('saves every email address in lowercase, because it compares them that way', async () => {
    const user = await createUser(NEW_USER);
    expect(user.email).toBe('ada@example.com');

    const updatedUser = await updateUser(user.id, { email: 'Countess@Example.com' });
    expect(updatedUser.email).toBe('countess@example.com');

    await expect(createUser({ ...NEW_USER, email: 'countess@example.com' })).rejects.toThrow();
  });

  it('gives a new account the role with the fewest rights', async () => {
    const { user } = await authService.register({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'a long password',
    });

    expect(user.role).toBe('viewer');
  });

  it('keeps what only the server may change, whatever a request contains', async () => {
    const { getPerson } = startMockApi('admin');
    const viewer = getPerson('viewer');
    const changes = {
      name: 'New Name',
      id: getPerson('super_admin').id,
      createdAt: '2020-01-31T00:00:00Z',
      lastActiveAt: null,
    };

    expect(await updateUser(viewer.id, changes)).toEqual({ ...viewer, name: 'New Name' });
  });

  it('saves a new password only with a link that works', async () => {
    const reset = { token: DEMO_RESET_TOKEN, password: 'a long password' };

    await expect(authService.resetPassword({ ...reset, token: 'old' })).rejects.toMatchObject({
      status: 422,
      code: 'invalid_reset_token',
    });
    expect(await authService.getSession()).not.toBeNull();

    // Whoever knew the old password may be signed in somewhere, so every session ends.
    await authService.resetPassword(reset);
    expect(await authService.getSession()).toBeNull();
  });
});

describe('the audit log of the mock API', () => {
  const credentials = { email: DEMO_ACCOUNTS.admin.email, password: 'any', isRemembered: false };
  const params = { search: '', page: 1, pageSize: 10 };

  it('records who comes, who goes and who is turned away', async () => {
    const { database, changePerson } = startMockApi('admin');

    await authService.signOut();
    await authService.signIn(credentials);
    await expect(
      authService.signIn({ ...credentials, email: 'nobody@example.com' }),
    ).rejects.toThrow();
    changePerson('admin', { status: 'suspended' });
    await expect(authService.signIn(credentials)).rejects.toThrow();

    const person = { id: 'usr_0026', name: DEMO_ACCOUNTS.admin.name };
    expect(database.read().auditLog.slice(0, 4)).toMatchObject([
      { action: 'signed_in', outcome: 'failed', actor: null, target: person },
      { action: 'signed_in', outcome: 'failed', actor: null, target: null },
      { action: 'signed_in', outcome: 'success', actor: person },
      { action: 'signed_out', outcome: 'success', actor: person },
    ]);
    // Some people type their password into the wrong field, so the address is not recorded.
    expect(JSON.stringify(database.read().auditLog)).not.toContain('nobody@example.com');
  });

  it('has an entry for every kind of change, but no private values', async () => {
    const { database, getPerson } = startMockApi('super_admin');
    const { id } = getPerson('viewer');

    await updateUser(id, {
      name: 'New Name',
      email: 'new.name@example.com',
      notes: 'Private',
      role: 'editor',
      status: 'suspended',
      suspensionReason: 'Private',
      accessExpiresOn: null,
    });

    const entries = database.read().auditLog.slice(0, 3);
    expect(entries.map(({ action, changes }) => [action, changes]).sort()).toEqual([
      ['role_changed', [{ field: 'role', from: 'viewer', to: 'editor' }]],
      ['user_suspended', [{ field: 'status', from: 'active', to: 'suspended' }]],
      [
        'user_updated',
        [
          { field: 'email', from: DEMO_ACCOUNTS.viewer.email, to: 'new.name@example.com' },
          { field: 'accessExpiresOn', from: expect.stringMatching(/^\d{4}-/) as string, to: null },
        ],
      ],
    ]);
    expect(JSON.stringify(entries)).not.toContain('Private');
  });

  it('has a person who registers as a new account and as a sign-in', async () => {
    const { database } = startMockApi('super_admin');

    const { user } = await authService.register({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'a long password',
    });

    const actor = { id: user.id, name: user.name };
    expect(database.read().auditLog.slice(0, 2)).toMatchObject([
      { action: 'signed_in', actor },
      { action: 'account_created', actor },
    ]);
  });

  it('counts a suspension only once, also when its reason changes later', async () => {
    const { database, getPerson } = startMockApi('super_admin');
    const { id } = getPerson('viewer');

    await updateUser(id, { status: 'suspended', suspensionReason: 'Lost a laptop' });
    await updateUser(id, { status: 'suspended', suspensionReason: 'Found it, but too late' });

    const actions = database.read().auditLog.map(({ action }) => action);
    expect(actions.slice(0, 2)).toEqual(['user_updated', 'user_suspended']);
  });

  it('tells which role a new account starts with', async () => {
    const { database } = startMockApi('super_admin');

    await createUser({ ...NEW_USER, role: 'admin' });

    expect(database.read().auditLog[0]).toMatchObject({
      action: 'user_added',
      target: { name: NEW_USER.name },
      changes: [{ field: 'role', from: null, to: 'admin' }],
    });
  });

  it('names the changes that it refused', async () => {
    const { database, getPerson } = startMockApi('admin');
    const actor = { name: DEMO_ACCOUNTS.admin.name };
    const target = { name: DEMO_ACCOUNTS.super_admin.name };

    await expect(updateUser(getPerson('super_admin').id, { role: 'viewer' })).rejects.toThrow();
    await expect(updateUser(getPerson('admin').id, { role: 'super_admin' })).rejects.toThrow();
    await expect(deleteUsers([getPerson('super_admin').id])).rejects.toThrow();

    expect(database.read().auditLog.slice(0, 3)).toMatchObject([
      { action: 'user_deleted', outcome: 'denied', actor, target },
      { action: 'role_changed', outcome: 'denied', actor, target: actor },
      { action: 'role_changed', outcome: 'denied', actor, target },
    ]);
  });

  it('records requests that the app would never send', async () => {
    const { database } = startMockApi('editor');

    await expect(fetchUser('usr_0001')).rejects.toThrow();

    expect(database.read().auditLog[0]).toMatchObject({
      action: 'forbidden_request',
      outcome: 'denied',
      actor: { name: DEMO_ACCOUNTS.editor.name },
    });
  });

  it('tells what an admin has tried, also when nothing would have changed', async () => {
    const { database, getPerson } = startMockApi('admin');
    const denied = { outcome: 'denied', actor: { name: DEMO_ACCOUNTS.admin.name } };

    await expect(createUser({ ...NEW_USER, role: 'super_admin' })).rejects.toThrow();
    await expect(updateUser(getPerson('super_admin').id, {})).rejects.toThrow();

    expect(database.read().auditLog.slice(0, 2)).toMatchObject([
      { ...denied, action: 'forbidden_request' },
      {
        ...denied,
        action: 'user_added',
        changes: [{ field: 'role', from: null, to: 'super_admin' }],
      },
    ]);
  });

  it('opens for super admins only', async () => {
    startMockApi('super_admin');
    expect((await fetchAuditLog(params)).items).toHaveLength(10);

    startMockApi('admin');
    await expect(fetchAuditLog(params)).rejects.toMatchObject({ status: 403 });
  });
});

describe('the permissions in the mock API', () => {
  const forbidden = expect.objectContaining({ status: 403 }) as Error;

  it.each(['editor', 'viewer'] as const)('keep a person with the role %s away', async (role) => {
    const { getPerson } = startMockApi(role);

    await expect(fetchUsers({ ...userSearchSchema.parse({}), pageSize: 10 })).rejects.toThrow(
      forbidden,
    );
    await expect(fetchUser(getPerson('admin').id)).rejects.toThrow(forbidden);
    await expect(createUser(NEW_USER)).rejects.toThrow(forbidden);
    await expect(updateUser(getPerson(role).id, { role: 'admin' })).rejects.toThrow(forbidden);
    await expect(deleteUsers([getPerson('admin').id])).rejects.toThrow(forbidden);
    await expect(fetchActivity(null)).rejects.toThrow(forbidden);
  });

  it('let an admin manage editors and viewers, but nobody above them', async () => {
    const { database, getPerson } = startMockApi('admin');
    const [superAdmin, viewer] = [getPerson('super_admin'), getPerson('viewer')];

    expect(await updateUser(viewer.id, { role: 'editor' })).toMatchObject({ role: 'editor' });
    await expect(updateUser(viewer.id, { role: 'admin' })).rejects.toThrow(forbidden);
    await expect(createUser({ ...NEW_USER, role: 'super_admin' })).rejects.toThrow(forbidden);
    await expect(updateUser(superAdmin.id, { name: 'Nobody' })).rejects.toThrow(forbidden);

    // One person who is off limits is enough to refuse the whole list.
    await expect(deleteUsers([viewer.id, superAdmin.id])).rejects.toThrow(forbidden);
    expect(database.read().users).toHaveLength(57);
  });

  it('let a super admin manage other admins', async () => {
    const { database, getPerson } = startMockApi('super_admin');
    const admin = getPerson('admin');

    expect(await createUser({ ...NEW_USER, role: 'admin' })).toMatchObject({ role: 'admin' });
    expect(await updateUser(admin.id, { role: 'super_admin' })).toMatchObject({
      role: 'super_admin',
    });
    await deleteUsers([admin.id]);

    expect(database.read().users.map(({ id }) => id)).not.toContain(admin.id);
  });

  it.each(['super_admin', 'admin'] as const)(
    'let nobody with the role %s change their own access',
    async (role) => {
      const person = startMockApi(role).getPerson(role);

      expect(await updateUser(person.id, { name: 'New Name' })).toMatchObject({ name: 'New Name' });
      for (const changes of [{ role: 'viewer' }, { accessExpiresOn: '2099-12-31' }] as const) {
        await expect(updateUser(person.id, changes)).rejects.toMatchObject({
          status: 409,
          code: 'cannot_change_own_access',
        });
      }
      await expect(deleteUsers([person.id])).rejects.toMatchObject({ status: 409 });
    },
  );
});

describe('the end of someone’s access in the mock API', () => {
  const credentials = { email: DEMO_ACCOUNTS.admin.email, password: 'any', isRemembered: true };

  it.each([
    ['is suspended', { status: 'suspended' }, 403, 'account_suspended'],
    ['has reached the end date', { accessExpiresOn: '2020-01-31' }, 403, 'access_ended'],
    ['has not accepted the invitation', { status: 'invited' }, 401, 'invalid_credentials'],
  ] as const)('keeps a person out who %s', async (_reason, changes, status, code) => {
    const { changePerson } = startMockApi('admin');
    expect(await authService.getSession()).not.toBeNull();

    changePerson('admin', changes);

    // The open session ends at once, and there is no way to start a new one.
    expect(await authService.getSession()).toBeNull();
    await expect(deleteUsers(['usr_0001'])).rejects.toMatchObject({ status: 401 });
    await expect(authService.signIn(credentials)).rejects.toMatchObject({ status, code });
  });

  it('comes after the end date, not on it', async () => {
    const { changePerson } = startMockApi('admin');

    changePerson('admin', { accessExpiresOn: toCalendarDate(new Date()) });

    expect(await authService.getSession()).not.toBeNull();
  });

  it.each([
    ['admin', 8],
    ['viewer', 30 * 24],
  ] as const)('lets a person with the role %s stay signed in for %i hours', async (role, hours) => {
    const { database } = startMockApi(role);

    await authService.signIn({ ...credentials, email: DEMO_ACCOUNTS[role].email });

    const { session } = database.read();
    const duration = new Date(session?.expiresAt ?? 0).getTime() - Date.now();
    expect(duration / 3_600_000).toBeCloseTo(hours, 1);
  });

  it.each([
    ['admin', 'has asked to stay signed in', true, 15],
    ['viewer', 'has asked for nothing', false, 30],
    ['viewer', 'has asked to stay signed in', true, undefined],
  ] as const)(
    'comes for an inactive %s who %s after the right time',
    async (role, _wish, isRemembered, minutes) => {
      startMockApi(role);

      const session = await authService.signIn({
        ...credentials,
        email: DEMO_ACCOUNTS[role].email,
        isRemembered,
      });

      expect(session.idleTimeoutMinutes).toBe(minutes);
      expect(await authService.getSession()).toEqual(session);
    },
  );
});
