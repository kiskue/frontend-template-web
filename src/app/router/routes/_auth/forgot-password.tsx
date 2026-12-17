import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { Alert } from '@/components/feedback/Alert';
import { TextLink } from '@/components/shared/TextLink';
import { DEMO_RESET_TOKEN } from '@/constants/demo-accounts';
import { ForgotPasswordForm } from '@/features/auth';
import { env } from '@/lib/env';

/** Open to people who are signed in as well, because their link can be too old. */
export const Route = createFileRoute('/_auth/forgot-password')({
  head: () => createPageTitle('Forgot your password?'),
  component: ForgotPasswordRoute,
});

function ForgotPasswordRoute() {
  return (
    <>
      <h1 className="text-title">Forgot your password?</h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        We send you a link to choose a new one. Or go{' '}
        <TextLink to="/login">back to the sign-in</TextLink>.
      </p>
      {env.isApiMockingEnabled && (
        <Alert variant="info" title="This is a demo" className="mb-5">
          It sends no emails.{' '}
          <TextLink to="/reset-password" hash={DEMO_RESET_TOKEN}>
            Open the page behind the link
          </TextLink>
        </Alert>
      )}
      <ForgotPasswordForm />
    </>
  );
}
