import { createColumnHelper } from '@tanstack/react-table';

import type { DataTableFeatures } from '@/components/data-display/data-table.features';

import type { AuditEntry } from '../types/audit-log.types';

import { EntrySummary } from './EntrySummary';
import { EntryTime } from './EntryTime';
import { OutcomeBadge } from './OutcomeBadge';

const columnHelper = createColumnHelper<DataTableFeatures, AuditEntry>();

/** The log has one order, the newest first, so no column can be sorted. */
export const auditLogColumns = columnHelper.columns([
  columnHelper.display({
    id: 'event',
    meta: { className: 'w-full' },
    header: 'Event',
    cell: ({ row }) => <EntrySummary entry={row.original} />,
  }),
  columnHelper.accessor('outcome', {
    header: 'Result',
    cell: ({ row }) => <OutcomeBadge outcome={row.original.outcome} />,
  }),
  columnHelper.accessor('ipAddress', {
    meta: { className: 'hidden lg:table-cell' },
    header: 'IP address',
  }),
  columnHelper.accessor('occurredAt', {
    meta: { className: 'hidden lg:table-cell' },
    header: 'Time',
    cell: ({ row }) => <EntryTime value={row.original.occurredAt} />,
  }),
]);
