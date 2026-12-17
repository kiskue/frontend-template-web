import { notFound } from '@tanstack/react-router';

import type { Session } from '@/features/auth';
import { hasPermission, type Permission } from '@/lib/permissions';

/**
 * Keeps a page closed for people without a permission. Call it in `beforeLoad`, and set
 * `notFoundComponent: RouteForbidden` next to it: the router shows that in place of the page, and
 * loads nothing for the page or the ones below it.
 *
 * Like the check for a session, this is navigation and not security. The server has to refuse too.
 */
export function requirePermission({ user }: Session, permission: Permission): void {
  if (!hasPermission(user.role, permission)) throw notFound();
}
