import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { requireVisitor } from '@/app/router/requireVisitor';
import { Alert } from '@/components/feedback/Alert';
import { TextLink } from '@/components/shared/TextLink';
import { DEMO_ACCOUNTS } from '@/constants/demo-accounts';
import { LoginForm } from '@/features/auth';
import { env } from '@/lib/env';

export const Route = createFileRoute('/_auth/login')({
  beforeLoad: requireVisitor,
  head: () => createPageTitle('Sign in'),
  component: LoginRoute,
});

const MESSAGES = {
  'session-expired': 'Your session has ended. Sign in to continue where you left off.',
  inactive:
    'You were signed out because nobody used the app for a while. Sign in to continue where you left off.',
  'password-changed': 'Your new password is saved. Sign in with it.',
};

function LoginRoute() {
  const { redirect, reason } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <>
      <h1 className="text-title">Sign in</h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        New here?{' '}
        <TextLink to="/register" search={{ redirect }}>
          Create an account
        </TextLink>
      </p>
      {reason && (
        <Alert variant={reason === 'password-changed' ? 'success' : 'warning'} className="mb-5">
          {MESSAGES[reason]}
        </Alert>
      )}
      <LoginForm
        onSignedIn={() => navigate({ href: redirect ?? '/dashboard', replace: true })}
        demoAccounts={env.isApiMockingEnabled ? DEMO_ACCOUNTS : undefined}
      />
      <p className="mt-6">
        <TextLink to="/forgot-password">Forgot your password?</TextLink>
      </p>
    </>
  );
}
