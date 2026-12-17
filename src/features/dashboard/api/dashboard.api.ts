import { apiClient } from '@/lib/api/client';

import { activityPageSchema, dashboardSummarySchema } from '../schemas/dashboard.schema';
import type { ActivityPage, DashboardSummary } from '../types/dashboard.types';

export function fetchDashboardSummary(signal?: AbortSignal): Promise<DashboardSummary> {
  return apiClient.get('/dashboard/summary', { schema: dashboardSummarySchema, signal });
}

export function fetchActivity(cursor: string | null, signal?: AbortSignal): Promise<ActivityPage> {
  return apiClient.get('/dashboard/activity', {
    params: { cursor },
    schema: activityPageSchema,
    signal,
  });
}
