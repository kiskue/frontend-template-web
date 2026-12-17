import type { z } from 'zod';

import type { activityPageSchema, dashboardSummarySchema } from '../schemas/dashboard.schema';

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
export type ActivityPage = z.infer<typeof activityPageSchema>;
export type Activity = ActivityPage['items'][number];
