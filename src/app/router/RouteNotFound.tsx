import { Link } from '@tanstack/react-router';
import { CompassIcon } from 'lucide-react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { Button } from '@/components/ui/button';

export function RouteNotFound() {
  return (
    <PageContainer>
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        icon={CompassIcon}
        title="There is no page at this address"
        description="Check the address for typing mistakes. The page may also have moved."
        action={
          <Button asChild>
            <Link to="/">Go to the home page</Link>
          </Button>
        }
        className="min-h-[50dvh]"
      />
    </PageContainer>
  );
}
