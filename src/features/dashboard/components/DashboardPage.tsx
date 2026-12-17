import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCwIcon } from 'lucide-react';

import { RelativeTime } from '@/components/data-display/RelativeTime';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils/cn';

import { dashboardKeys, dashboardSummaryQueryOptions } from '../api/dashboard.queries';

import { RecentActivityCard } from './RecentActivityCard';
import { SignupsCard } from './SignupsCard';
import { UserCounts } from './UserCounts';
import { UsersByRoleCard } from './UsersByRoleCard';

interface DashboardPageProps {
  /** Adds what names single people: the links to the user list, and the recent activity. */
  canManageUsers: boolean;
}

export function DashboardPage({ canManageUsers }: DashboardPageProps) {
  const queryClient = useQueryClient();
  const summaryQuery = useQuery(dashboardSummaryQueryOptions);
  const isRefreshing = useIsFetching({ queryKey: dashboardKeys.all }) > 0;

  return (
    <PageContainer>
      <PageHeader
        title="Dashboard"
        description={
          summaryQuery.data ? (
            <>
              Updated <RelativeTime value={new Date(summaryQuery.dataUpdatedAt).toISOString()} />
            </>
          ) : (
            // Keeps the place of this line, so that nothing below it moves later.
            summaryQuery.isPending && <Skeleton className="h-6 w-24" />
          )
        }
        actions={
          <Button
            variant="outline"
            isInactive={isRefreshing}
            onClick={() => void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })}
          >
            <RefreshCwIcon aria-hidden="true" className={cn(isRefreshing && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {summaryQuery.isLoadingError ? (
        <ErrorState
          title="The figures could not be loaded"
          description={getErrorMessage(summaryQuery.error)}
          onRetry={() => void summaryQuery.refetch()}
          isRetrying={summaryQuery.isFetching}
          className="rounded-lg border bg-card"
        />
      ) : (
        <>
          <UserCounts counts={summaryQuery.data?.userCounts} hasLinks={canManageUsers} />
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <SignupsCard weeks={summaryQuery.data?.signupsByWeek} />
            <UsersByRoleCard roles={summaryQuery.data?.usersByRole} />
          </div>
        </>
      )}

      {canManageUsers && <RecentActivityCard />}
    </PageContainer>
  );
}
