import { ChartColumnIcon, TableIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import type { DashboardSummary } from '../types/dashboard.types';

import { SignupsChart, SignupsTable } from './SignupsChart';

interface SignupsCardProps {
  weeks: DashboardSummary['signupsByWeek'] | undefined;
}

export function SignupsCard({ weeks }: SignupsCardProps) {
  const [isTableShown, setIsTableShown] = useState(false);
  const ToggleIcon = isTableShown ? ChartColumnIcon : TableIcon;

  function renderContent() {
    if (!weeks) return <Skeleton className="h-56 w-full" />;

    return isTableShown ? <SignupsTable weeks={weeks} /> : <SignupsChart weeks={weeks} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New users per week</CardTitle>
        <CardAction>
          <Button
            variant="ghost"
            size="sm"
            disabled={!weeks}
            onClick={() => setIsTableShown(!isTableShown)}
          >
            <ToggleIcon aria-hidden="true" />
            {isTableShown ? 'Show chart' : 'Show table'}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>{renderContent()}</CardContent>
    </Card>
  );
}
