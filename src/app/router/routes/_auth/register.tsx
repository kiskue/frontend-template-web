import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { requireVisitor } from '@/app/router/requireVisitor';
import { Alert } from '@/components/feedback/Alert';
import { TextLink } from '@/components/shared/TextLink';
import { RegistrationForm } from '@/features/auth';
import { env } from '@/lib/env';

export const Route = createFileRoute('/_auth/register')({
  beforeLoad: requireVisitor,
  head: () => createPageTitle('Create an account'),
  component: RegisterRoute,
});

function RegisterRoute() {
  const { redirect } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <>
      <h1 className="text-title">Create an account</h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        Already have one?{' '}
        <TextLink to="/login" search={{ redirect }}>
          Sign in
        </TextLink>
      </p>
      {env.isApiMockingEnabled && (
        <Alert variant="info" title="This is a demo" className="mb-5">
          Your account exists only in this browser. Do not use a real password.
        </Alert>
      )}
      <RegistrationForm
        onRegistered={() => navigate({ href: redirect ?? '/dashboard', replace: true })}
      />
    </>
  );
}
