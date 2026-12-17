import { apiClient } from '@/lib/api/client';

import { auditEntryPageSchema } from '../schemas/audit-entry.schema';
import type { AuditEntryPage, AuditLogParams } from '../types/audit-log.types';

export function fetchAuditLog(
  params: AuditLogParams,
  signal?: AbortSignal,
): Promise<AuditEntryPage> {
  return apiClient.get('/audit-log', {
    params: { ...params },
    schema: auditEntryPageSchema,
    signal,
  });
}
