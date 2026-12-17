import type { UserRole } from '@/lib/permissions';

/**
 * One account per role. They exist only in the mock API, which accepts any password, so there is
 * none to leak.
 */
export const DEMO_ACCOUNTS: Record<UserRole, { name: string; email: string }> = {
  super_admin: { name: 'Dana Whitfield', email: 'superadmin@example.com' },
  admin: { name: 'Camille Laurent', email: 'admin@example.com' },
  editor: { name: 'Lars Eriksen', email: 'editor@example.com' },
  viewer: { name: 'Tomás Rivera', email: 'viewer@example.com' },
};

/** The mock API sends no emails. It accepts this token in place of the one from a link. */
export const DEMO_RESET_TOKEN = 'demo';
