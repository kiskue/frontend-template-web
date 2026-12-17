import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { useEffect } from 'react';

import { ErrorState } from '@/components/feedback/ErrorState';
import { PageContainer } from '@/components/shared/PageContainer';
import { getErrorMessage } from '@/lib/api/errors';

/** Takes the place of a page that failed to load or crashed. The layout around it keeps working. */
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();

  // Without this, a query that failed would throw its old error again instead of retrying.
  useEffect(() => reset(), [reset]);

  return (
    <PageContainer>
      <h1 className="sr-only">Something went wrong</h1>
      <ErrorState
        title="This page could not be shown"
        description={getErrorMessage(error)}
        onRetry={() => void router.invalidate()}
      />
    </PageContainer>
  );
}
