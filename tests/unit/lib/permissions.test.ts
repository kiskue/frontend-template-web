import { describe, expect, it } from 'vitest';

import {
  canChangeAccess,
  canEditUser,
  canManageRole,
  hasPermission,
  isAdminRole,
  USER_ROLES,
  type Permission,
  type UserRole,
} from '@/lib/permissions';

/** A type error says when one is missing. */
const PERMISSIONS = Object.keys({
  'users:manage': true,
  'admins:manage': true,
  'audit-log:view': true,
} satisfies Record<Permission, true>) as Permission[];

function createPerson(role: UserRole, id = `usr_${role}`) {
  return { id, role };
}

describe('canManageRole', () => {
  it.each([
    ['super_admin', ['super_admin', 'admin', 'editor', 'viewer']],
    ['admin', ['editor', 'viewer']],
    ['editor', []],
    ['viewer', []],
  ] as const)('decides for a person with the role %s', (role, manageableRoles) => {
    expect(USER_ROLES.filter((otherRole) => canManageRole(role, otherRole))).toEqual(
      manageableRoles,
    );
  });
});

describe('every role, also one that you add', () => {
  it.each(USER_ROLES)('%s cannot give anyone a right that it does not have', (role) => {
    const roles = USER_ROLES.filter((otherRole) => canManageRole(role, otherRole));
    const rights = PERMISSIONS.filter((permission) =>
      roles.some((otherRole) => hasPermission(otherRole, permission)),
    );

    expect(rights.filter((permission) => !hasPermission(role, permission))).toEqual([]);
  });
});

describe('isAdminRole', () => {
  it('is true for everyone who manages users', () => {
    expect(USER_ROLES.filter(isAdminRole)).toEqual(['super_admin', 'admin']);
  });
});

describe('the own account', () => {
  it.each(USER_ROLES)('can be edited, but not removed, by a person with the role %s', (role) => {
    const person = createPerson(role);

    expect(canEditUser(person, person)).toBe(true);
    expect(canChangeAccess(person, person)).toBe(false);
  });
});

describe('the account of someone else', () => {
  it('is off limits for an admin when it belongs to another admin', () => {
    const [admin, otherAdmin] = [createPerson('admin'), createPerson('admin', 'usr_other')];

    expect(canEditUser(admin, otherAdmin)).toBe(false);
    expect(canChangeAccess(admin, otherAdmin)).toBe(false);
    expect(canChangeAccess(admin, createPerson('editor'))).toBe(true);
  });

  it('is never off limits for a super admin', () => {
    const superAdmin = createPerson('super_admin');

    for (const role of USER_ROLES) {
      const user = createPerson(role, 'usr_other');
      expect(canEditUser(superAdmin, user)).toBe(true);
      expect(canChangeAccess(superAdmin, user)).toBe(true);
    }
  });
});
