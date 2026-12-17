import type { z } from 'zod';

import type { auditEntryPageSchema } from '../schemas/audit-entry.schema';
import type { auditLogSearchSchema } from '../schemas/audit-log-search.schema';

export type AuditEntryPage = z.infer<typeof auditEntryPageSchema>;
export type AuditEntry = AuditEntryPage['items'][number];
export type AuditLogSearch = z.infer<typeof auditLogSearchSchema>;

/** Everything that decides which entries the page shows. */
export interface AuditLogParams extends AuditLogSearch {
  pageSize: number;
}
