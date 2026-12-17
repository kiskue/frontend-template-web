import { z } from 'zod';

import { AUDIT_OUTCOMES } from './audit-entry.schema';

/** The part of the log that lives in the URL. A wrong value falls back to its default. */
export const auditLogSearchSchema = z.object({
  // The router reads "?search=1234" as a number. Here, everything is text.
  search: z.coerce.string<string>().trim().default('').catch(''),
  outcome: z.enum(AUDIT_OUTCOMES).optional().catch(undefined),
  page: z.number().int().min(1).default(1).catch(1),
});
