import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getRoleLabel, USER_ROLES } from '@/lib/permissions';
import { getLocale } from '@/lib/utils/getLocale';

import type { DashboardSummary } from '../types/dashboard.types';

interface UsersByRoleCardProps {
  roles: DashboardSummary['usersByRole'] | undefined;
}

const percentFormatter = new Intl.NumberFormat(getLocale(), { style: 'percent' });

export function UsersByRoleCard({ roles }: UsersByRoleCardProps) {
  const total = roles?.reduce((sum, { count }) => sum + count, 0) ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users by role</CardTitle>
      </CardHeader>
      <CardContent>
        {roles ? (
          <ul className="space-y-5">
            {roles.map(({ role, count }) => {
              const share = total === 0 ? 0 : count / total;

              return (
                <li key={role}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span>{getRoleLabel(role)}</span>
                    <span className="tabular-nums">
                      <span className="font-semibold">{count}</span>{' '}
                      <span className="text-muted-foreground">
                        ({percentFormatter.format(share)})
                      </span>
                    </span>
                  </div>
                  <div aria-hidden="true" className="mt-2 h-2 rounded-[4px] bg-muted">
                    <div
                      className="h-full rounded-[4px] bg-chart-1 forced-colors:bg-[CanvasText]"
                      style={{ width: `${share * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="space-y-5">
            {USER_ROLES.map((role) => (
              <Skeleton key={role} className="h-9" />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
