import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { fetchActivity, fetchDashboardSummary } from './dashboard.api';

const REFRESH_INTERVAL_MS = 60_000;

export const dashboardKeys = {
  all: ['dashboard'],
  summary: ['dashboard', 'summary'],
  activity: ['dashboard', 'activity'],
} as const;

/**
 * Other features change these numbers without knowing about the dashboard. So the numbers are always
 * refreshed when the page opens, and once a minute while it stays open in a visible tab.
 */
const alwaysCurrent = { staleTime: 0, refetchInterval: REFRESH_INTERVAL_MS };

export const dashboardSummaryQueryOptions = queryOptions({
  queryKey: dashboardKeys.summary,
  queryFn: ({ signal }) => fetchDashboardSummary(signal),
  ...alwaysCurrent,
});

export const activityQueryOptions = infiniteQueryOptions({
  queryKey: dashboardKeys.activity,
  queryFn: ({ pageParam, signal }) => fetchActivity(pageParam, signal),
  initialPageParam: null as string | null,
  getNextPageParam: (lastPage) => lastPage.nextCursor,
  ...alwaysCurrent,
});
