import { Link } from '@tanstack/react-router';
import { LockIcon } from 'lucide-react';
import { useEffect } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { MAIN_CONTENT_ID } from '@/components/shared/SkipLink';
import { Button } from '@/components/ui/button';

/** Takes the place of a page that is off limits. See requirePermission. */
export function RouteForbidden() {
  // A page can close while somebody works on it, because their role has changed. What had the focus is
  // gone then, and a keyboard would have to start again at the top.
  useEffect(() => {
    if (document.activeElement === document.body) document.getElementById(MAIN_CONTENT_ID)?.focus();
  }, []);

  return (
    <PageContainer>
      <h1 className="sr-only">No access</h1>
      <EmptyState
        icon={LockIcon}
        title="You do not have access to this page"
        description="Ask an administrator if you need it for your work."
        action={
          <Button asChild>
            <Link to="/dashboard">Go to the dashboard</Link>
          </Button>
        }
        className="min-h-[50dvh]"
      />
    </PageContainer>
  );
}
