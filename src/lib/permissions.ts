/**
 * Who may do what. The interface shows only what someone can do, and the mock API refuses the rest.
 * Your server needs the same rules, and only there they protect anything: everyone can change the
 * code that runs in their own browser.
 */

/** From the most to the least powerful. */
export const USER_ROLES = ['super_admin', 'admin', 'editor', 'viewer'] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** Named after what someone does. Components ask for a permission and never for a role. */
export type Permission =
  /** See the users. Add, change and delete everyone who is not an admin. */
  | 'users:manage'
  /** The same for admins and super admins. Also needed to make someone an admin. */
  | 'admins:manage'
  /** See who did what. Only for super admins, because the log is also about the admins. */
  | 'audit-log:view';

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super admin',
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
};

const PERMISSIONS_BY_ROLE: Record<UserRole, readonly Permission[]> = {
  super_admin: ['users:manage', 'admins:manage', 'audit-log:view'],
  admin: ['users:manage'],
  editor: [],
  viewer: [],
};

interface Person {
  id: string;
  role: UserRole;
}

export function getRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return PERMISSIONS_BY_ROLE[role].includes(permission);
}

/** Whoever manages users is an admin, whatever the role is called. */
export function isAdminRole(role: UserRole): boolean {
  return hasPermission(role, 'users:manage');
}

/**
 * Whether someone with `role` may give another person `otherRole`, or take it away from them. Nobody
 * gives away a right that they do not have: they could give it to a second account of their own.
 */
export function canManageRole(role: UserRole, otherRole: UserRole): boolean {
  if (hasPermission(role, 'admins:manage')) return true;

  return (
    hasPermission(role, 'users:manage') &&
    !isAdminRole(otherRole) &&
    PERMISSIONS_BY_ROLE[otherRole].every((permission) => hasPermission(role, permission))
  );
}

/** Covers the name, the email address and everything else that gives nobody more or less access. */
export function canEditUser(person: Person, user: Person): boolean {
  return person.id === user.id || canManageRole(person.role, user.role);
}

/**
 * Covers the role, the status, the end of the access and the deletion. Nobody can do this to their own
 * account, so whoever removes a super admin stays one. Only the server can make sure that two people
 * do not remove each other at the same moment.
 */
export function canChangeAccess(person: Person, user: Person): boolean {
  return person.id !== user.id && canManageRole(person.role, user.role);
}
