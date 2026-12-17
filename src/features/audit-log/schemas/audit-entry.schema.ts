import { z } from 'zod';

import { dateTimeSchema } from '@/lib/validation/date-time.schema';

/** "denied" means without the permission. "failed" is everything else that went wrong. */
export const AUDIT_OUTCOMES = ['success', 'denied', 'failed'] as const;

/** The name stays readable after the account has been deleted. */
const personSchema = z.object({ id: z.string(), name: z.string() });

/** One event as the API returns it. Only the server writes entries, and nobody can change them. */
const auditEntrySchema = z.object({
  id: z.string(),
  occurredAt: dateTimeSchema,
  /** Null when nobody was signed in, for example after a wrong password. */
  actor: personSchema.nullable(),
  /** Any text is valid, because a log must not close when a newer server records something new. */
  action: z.string(),
  target: personSchema.nullable(),
  outcome: z.enum(AUDIT_OUTCOMES),
  /** What changed in someone's access. Other values are private and stay out of the log. */
  changes: z.array(
    z.object({ field: z.string(), from: z.string().nullable(), to: z.string().nullable() }),
  ),
  ipAddress: z.string(),
});

/** One page of the log, newest first. `totalItems` counts every match, not only this page. */
export const auditEntryPageSchema = z.object({
  items: z.array(auditEntrySchema),
  totalItems: z.number().int().nonnegative(),
});
