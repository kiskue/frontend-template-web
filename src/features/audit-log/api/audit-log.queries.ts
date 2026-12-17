import { queryOptions } from '@tanstack/react-query';

import { createQueryKeys } from '@/lib/query/query-keys';

import type { AuditLogParams } from '../types/audit-log.types';

import { fetchAuditLog } from './audit-log.api';

const auditLogKeys = createQueryKeys('audit-log');

export function auditLogQueryOptions(params: AuditLogParams) {
  return queryOptions({
    queryKey: auditLogKeys.list(params),
    queryFn: ({ signal }) => fetchAuditLog(params, signal),
    // Everything that people do adds an entry, so what is in the cache is outdated right away.
    staleTime: 0,
    // Keeps the current rows on screen while the next page or filter loads. An empty list is not
    // worth keeping: its explanation would be wrong for the next one.
    placeholderData: (previousPage) => (previousPage?.items.length ? previousPage : undefined),
  });
}
