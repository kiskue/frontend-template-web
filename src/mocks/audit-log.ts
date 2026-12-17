import type { AuditAction, AuditEntry } from '@/features/audit-log';
import type { User } from '@/features/users';

import { createId } from './createId';
import type { MockDatabase } from './database';

interface AuditEvent {
  action: AuditAction;
  /** Missing when nobody is signed in, for example after a wrong password. */
  actor?: User | undefined;
  target?: User | undefined;
  outcome?: AuditEntry['outcome'];
  changes?: AuditEntry['changes'];
  ipAddress?: string;
}

/** Reserved for examples, so it belongs to nobody. A server takes the address from the request. */
const EXAMPLE_IP_ADDRESS = '192.0.2.10';

function toPerson(user: User | undefined): AuditEntry['actor'] {
  return user ? { id: user.id, name: user.name } : null;
}

export function createAuditEntry(
  {
    action,
    actor,
    target,
    outcome = 'success',
    changes = [],
    ipAddress = EXAMPLE_IP_ADDRESS,
  }: AuditEvent,
  occurredAt: Date,
): AuditEntry {
  return {
    id: createId('log'),
    occurredAt: occurredAt.toISOString(),
    actor: toPerson(actor),
    action,
    target: toPerson(target),
    outcome,
    changes,
    ipAddress,
  };
}

/** Adds an entry to the audit log. On purpose, nothing can change or delete one. */
export function recordEvent(database: MockDatabase, event: AuditEvent): void {
  const entry = createAuditEntry(event, new Date());
  database.write({ auditLog: [entry, ...database.read().auditLog] });
}
