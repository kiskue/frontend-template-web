import { hasPermission, isAdminRole, type UserRole } from '@/lib/permissions';

/** Whether a change makes someone an admin, or an admin someone else. It needs more care than others. */
export function isAdminChange(oldRole: UserRole, newRole: UserRole): boolean {
  return oldRole !== newRole && (isAdminRole(oldRole) || isAdminRole(newRole));
}

/** What an admin change means for the person who gets `role`. */
export function describeAdminChange(role: UserRole): string {
  if (hasPermission(role, 'admins:manage')) {
    return 'This person can then add, change and delete everyone, other admins included.';
  }
  if (hasPermission(role, 'users:manage')) {
    return 'This person can then add, change and delete everyone who is not an admin.';
  }

  return 'This person loses access to the user list right away.';
}
