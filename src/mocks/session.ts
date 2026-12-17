import type { Session } from '@/features/auth';
import type { User } from '@/features/users';
import { hasPermission, isAdminRole, type Permission } from '@/lib/permissions';
import { toCalendarDate } from '@/lib/utils/formatDate';

import { recordEvent } from './audit-log';
import type { MockDatabase } from './database';
import { forbidden, unauthorized } from './problem';

const HOUR_MS = 60 * 60 * 1000;
const SHORT_SESSION_MS = 8 * HOUR_MS;
const LONG_SESSION_MS = 30 * 24 * HOUR_MS;
const IDLE_TIMEOUT_MINUTES = 30;
const ADMIN_IDLE_TIMEOUT_MINUTES = 15;

/** Starts a session and returns it the way the API describes it. */
export function startSession(database: MockDatabase, user: User, isRemembered: boolean): Session {
  // A lost device with the rights of an admin does more harm than the daily sign-in.
  const isLong = isRemembered && !isAdminRole(user.role);
  const duration = isLong ? LONG_SESSION_MS : SHORT_SESSION_MS;
  const expiresAt = new Date(Date.now() + duration).toISOString();
  database.write({ session: { userId: user.id, expiresAt, isLong } });

  return toSession(user, isLong);
}

/** Whoever wants to stay signed in may also leave the app alone. Admins never may. */
export function toSession({ id, name, email, role }: User, isLong: boolean): Session {
  const user = { id, name, email, role };
  if (isAdminRole(role)) return { user, idleTimeoutMinutes: ADMIN_IDLE_TIMEOUT_MINUTES };

  return isLong ? { user } : { user, idleTimeoutMinutes: IDLE_TIMEOUT_MINUTES };
}

/** The end date is the last day on which someone has access. */
export function hasAccess({ status, accessExpiresOn }: User): boolean {
  return (
    status === 'active' &&
    (accessExpiresOn === null || accessExpiresOn >= toCalendarDate(new Date()))
  );
}

/**
 * Returns the signed-in user, or undefined when nobody is signed in or the session has expired. It
 * checks the access with every request, so a suspension counts at once and not after the next sign-in.
 */
export function getSessionUser(database: MockDatabase): User | undefined {
  const { session, users } = database.read();
  if (!session || new Date(session.expiresAt) <= new Date()) return undefined;

  return users.find((user) => user.id === session.userId && hasAccess(user));
}

/** Returns the signed-in user. Refuses the request when there is none, or without the permission. */
export function requireUser(database: MockDatabase, permission?: Permission): User {
  const user = getSessionUser(database);
  if (!user) throw unauthorized();
  if (permission && !hasPermission(user.role, permission)) {
    // The app hides what someone cannot do, so a request like this one is worth a look.
    recordEvent(database, { action: 'forbidden_request', actor: user, outcome: 'denied' });
    throw forbidden();
  }

  return user;
}
