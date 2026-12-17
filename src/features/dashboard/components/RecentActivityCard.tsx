import { useInfiniteQuery } from '@tanstack/react-query';

import { RelativeTime } from '@/components/data-display/RelativeTime';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { getErrorMessage } from '@/lib/api/errors';

import { activityQueryOptions } from '../api/dashboard.queries';
import type { Activity } from '../types/dashboard.types';
import { describeActivity } from '../utils/describeActivity';

const PLACEHOLDER_COUNT = 5;

export function RecentActivityCard() {
  const activityQuery = useInfiniteQuery(activityQueryOptions);

  /** The button stays after the last part, so that nobody loses their place, and says why. */
  function getMoreLabel() {
    if (activityQuery.isFetchingNextPage) return 'Loading';

    return activityQuery.hasNextPage ? 'Show older activity' : 'No older activity';
  }

  function renderContent() {
    if (activityQuery.isPending) return <ActivityPlaceholders />;
    if (activityQuery.isLoadingError) {
      return (
        <ErrorState
          title="The activity could not be loaded"
          description={getErrorMessage(activityQuery.error)}
          onRetry={() => void activityQuery.refetch()}
          isRetrying={activityQuery.isFetching}
        />
      );
    }

    const { pages } = activityQuery.data;
    const activities = pages.flatMap((page) => page.items);
    if (activities.length === 0) {
      return (
        <EmptyState title="No activity yet" description="Changes to users will show up here." />
      );
    }

    return (
      <>
        <ul className="divide-y">
          {activities.map((activity) => (
            <ActivityItem key={activity.id} activity={activity} />
          ))}
        </ul>
        {(activityQuery.hasNextPage || pages.length > 1) && (
          <Button
            variant="outline"
            className="mt-4 w-full"
            isInactive={!activityQuery.hasNextPage || activityQuery.isFetchingNextPage}
            onClick={() => void activityQuery.fetchNextPage()}
          >
            {activityQuery.isFetchingNextPage && <Spinner />}
            {getMoreLabel()}
          </Button>
        )}
      </>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
      </CardHeader>
      <CardContent>{renderContent()}</CardContent>
    </Card>
  );
}

function ActivityItem({ activity }: { activity: Activity }) {
  return (
    <li className="flex items-center gap-3 py-2.5 first:pt-0">
      <PersonAvatar name={activity.actorName} />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{activity.actorName}</span> {describeActivity(activity)}
      </p>
      <span className="shrink-0 text-caption text-muted-foreground">
        <RelativeTime value={activity.occurredAt} />
      </span>
    </li>
  );
}

function ActivityPlaceholders() {
  return (
    <div role="status" aria-label="Loading activity" className="space-y-4">
      {Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 w-full max-w-72" />
        </div>
      ))}
    </div>
  );
}
