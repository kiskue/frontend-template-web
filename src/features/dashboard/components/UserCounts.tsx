import { Link } from '@tanstack/react-router';

import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';

import type { DashboardSummary } from '../types/dashboard.types';

type UserCountsData = DashboardSummary['userCounts'];

const COUNTS = [
  { key: 'total', label: 'All users', search: {} },
  { key: 'active', label: 'Active', search: { status: 'active' } },
  { key: 'invited', label: 'Invited', search: { status: 'invited' } },
  { key: 'suspended', label: 'Suspended', search: { status: 'suspended' } },
] as const;

const FIGURE_CLASS_NAME = 'flex h-full flex-col gap-1 px-5 py-4';

interface UserCountsProps {
  /** Placeholders are shown until the counts arrive. */
  counts: UserCountsData | undefined;
  /** Makes each figure a link to the users that it counts. Only for people who may see them. */
  hasLinks: boolean;
}

/** The key figures in one row. */
export function UserCounts({ counts, hasLinks }: UserCountsProps) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
      {COUNTS.map(({ key, label, search }) => {
        const figure = (
          <>
            <span className="text-label text-muted-foreground">{label}</span>
            {counts ? (
              <span className="text-figure">{counts[key]}</span>
            ) : (
              <Skeleton className="w-14 text-figure">&nbsp;</Skeleton>
            )}
          </>
        );

        return (
          <li key={key} className="bg-card">
            {hasLinks ? (
              <Link
                to="/dashboard/users"
                search={search}
                className={cn(
                  FIGURE_CLASS_NAME,
                  'outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                )}
              >
                {figure}
              </Link>
            ) : (
              <div className={FIGURE_CLASS_NAME}>{figure}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
