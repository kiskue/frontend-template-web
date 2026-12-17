import type { FieldOption } from '@/components/forms/form-field.types';
import { canManageRole, getRoleLabel, USER_ROLES, type UserRole } from '@/lib/permissions';

import type { UserStatus } from '../types/user.types';

export const USER_ROLE_OPTIONS: readonly FieldOption<UserRole>[] = USER_ROLES.map((role) => ({
  value: role,
  label: getRoleLabel(role),
}));

/** The roles that someone can give to another person. */
export function getAssignableRoleOptions(role: UserRole): FieldOption<UserRole>[] {
  return USER_ROLE_OPTIONS.filter((option) => canManageRole(role, option.value));
}

export const USER_STATUS_OPTIONS: readonly FieldOption<UserStatus>[] = [
  { value: 'active', label: 'Active', description: 'Can sign in.' },
  { value: 'invited', label: 'Invited', description: 'Has not accepted the invitation yet.' },
  { value: 'suspended', label: 'Suspended', description: 'Cannot sign in until you change this.' },
];

export function getStatusLabel(status: UserStatus): string {
  return USER_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}
