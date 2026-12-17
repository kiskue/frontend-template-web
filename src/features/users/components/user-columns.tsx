import { Link } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';

import type { DataTableFeatures } from '@/components/data-display/data-table.features';
import { RelativeTime } from '@/components/data-display/RelativeTime';
import { createSelectionColumn } from '@/components/data-display/selection-column';
import { sortableHeader } from '@/components/data-display/sortable-header';
import { getRoleLabel } from '@/lib/permissions';

import type { User } from '../types/user.types';

import { AccessEnd } from './AccessEnd';
import { FormattedDate } from './FormattedDate';
import { UserStatusBadge } from './UserStatusBadge';

const columnHelper = createColumnHelper<DataTableFeatures, User>();

/** Minor columns appear only when there is room for them. */
export const userColumns = columnHelper.columns([
  createSelectionColumn<User>({ getRowLabel: (user) => user.name }),
  columnHelper.accessor('name', {
    enableHiding: false,
    // On a phone, the name takes the space that is left and is cut off when that is too little.
    meta: { className: 'w-full max-w-0 sm:w-auto sm:max-w-none' },
    header: sortableHeader('Name'),
    cell: ({ row }) => (
      <div className="relative sm:max-w-64">
        <Link
          to="/dashboard/users/$userId"
          params={{ userId: row.original.id }}
          // On a touch screen, the whole cell opens the page. The name alone is a small target.
          className="block truncate rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:after:absolute pointer-coarse:after:inset-0"
        >
          {row.original.name}
        </Link>
        <span className="block truncate text-caption text-muted-foreground">
          {row.original.email}
        </span>
        <span className="block text-caption text-muted-foreground sm:hidden">
          {getRoleLabel(row.original.role)}
        </span>
      </div>
    ),
  }),
  columnHelper.accessor('role', {
    meta: { label: 'Role', className: 'hidden sm:table-cell' },
    header: sortableHeader('Role'),
    cell: ({ row }) => getRoleLabel(row.original.role),
  }),
  columnHelper.accessor('status', {
    meta: { label: 'Status' },
    header: sortableHeader('Status'),
    cell: ({ row }) => <UserStatusBadge status={row.original.status} />,
  }),
  columnHelper.accessor('accessExpiresOn', {
    // Without this, the first row decides about the direction, and most people have no end date.
    sortDescFirst: false,
    meta: { label: 'Access ends', className: 'hidden xl:table-cell' },
    header: sortableHeader('Access ends'),
    cell: ({ row }) => <AccessEnd date={row.original.accessExpiresOn} />,
  }),
  columnHelper.accessor('lastActiveAt', {
    meta: { label: 'Last active', className: 'hidden md:table-cell' },
    header: sortableHeader('Last active'),
    cell: ({ row }) =>
      row.original.lastActiveAt ? <RelativeTime value={row.original.lastActiveAt} /> : 'Never',
  }),
  columnHelper.accessor('createdAt', {
    meta: { label: 'Added', className: 'hidden lg:table-cell' },
    header: sortableHeader('Added'),
    cell: ({ row }) => <FormattedDate value={row.original.createdAt} />,
  }),
]);
