import { createFileRoute, useLocation } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { Alert } from '@/components/feedback/Alert';
import { TextLink } from '@/components/shared/TextLink';
import { ResetPasswordForm } from '@/features/auth';

/** Open to people who are signed in as well, because the link in the email always has to work. */
export const Route = createFileRoute('/_auth/reset-password')({
  head: () => createPageTitle('Choose a new password'),
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  const navigate = Route.useNavigate();
  // Browsers never send what follows the "#", so the token appears in no log of any server.
  const token = useLocation({ select: ({ hash }) => hash });

  return (
    <>
      <h1 className="mb-6 text-title">Choose a new password</h1>
      {token ? (
        <ResetPasswordForm
          token={token}
          leavePage={() =>
            navigate({ to: '/login', search: { reason: 'password-changed' }, replace: true })
          }
        />
      ) : (
        <Alert variant="warning">
          This link is not complete. Open the one in your email again, or ask for a new one.
        </Alert>
      )}
      <p className="mt-6">
        <TextLink to="/forgot-password">Get a new link</TextLink>
      </p>
    </>
  );
}
