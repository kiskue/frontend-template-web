import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { UserXIcon } from 'lucide-react';

import { createPageTitle } from '@/app/router/createPageTitle';
import { useCurrentUser } from '@/app/router/useCurrentUser';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { Button } from '@/components/ui/button';
import { UserDetailsPage, userQueryOptions } from '@/features/users';
import { hasStatus } from '@/lib/api/errors';

export const Route = createFileRoute('/dashboard/users/$userId')({
  // Waits for the user: without one, there is nothing to show on this page.
  loader: async ({ context: { queryClient }, params: { userId } }) => {
    try {
      await queryClient.query(userQueryOptions(userId));
    } catch (error) {
      if (hasStatus(error, 404)) throw notFound();
      throw error;
    }
  },
  staticData: { breadcrumb: 'User details' },
  head: () => createPageTitle('User details'),
  component: UserDetailsRoute,
  notFoundComponent: UserNotFound,
});

function UserDetailsRoute() {
  const { userId } = Route.useParams();
  const currentUser = useCurrentUser();
  const navigate = Route.useNavigate();

  return (
    <UserDetailsPage
      userId={userId}
      currentUser={currentUser}
      onDeleted={() => void navigate({ to: '/dashboard/users' })}
    />
  );
}

function UserNotFound() {
  return (
    <PageContainer>
      <h1 className="sr-only">User not found</h1>
      <EmptyState
        icon={UserXIcon}
        title="This user does not exist"
        description="The account may have been deleted."
        action={
          <Button asChild variant="outline">
            <Link to="/dashboard/users">Back to all users</Link>
          </Button>
        }
      />
    </PageContainer>
  );
}
