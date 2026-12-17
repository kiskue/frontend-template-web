import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormState } from 'react-hook-form';

import { Alert } from '@/components/feedback/Alert';
import { CheckboxField } from '@/components/forms/CheckboxField';
import { FormError } from '@/components/forms/FormError';
import { PasswordField } from '@/components/forms/PasswordField';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/button';
import { applyApiError } from '@/lib/forms/applyApiError';
import { getRoleLabel, USER_ROLES, type UserRole } from '@/lib/permissions';

import { useLogin } from '../hooks/useLogin';
import { loginSchema } from '../schemas/login.schema';
import type { LoginValues } from '../types/auth.types';

interface LoginFormProps {
  /** The button stays in its pending state until this has finished. */
  onSignedIn: () => void | Promise<void>;
  /** Accounts that accept any password. Pass them only when the mock API is in use. */
  demoAccounts?: Record<UserRole, { email: string }>;
}

export function LoginForm({ onSignedIn, demoAccounts }: LoginFormProps) {
  const login = useLogin();
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', isRemembered: false },
  });
  const { isSubmitting } = useFormState({ control: form.control });

  async function signIn(credentials: LoginValues) {
    try {
      await login.mutateAsync(credentials);
    } catch (error) {
      applyApiError(form, error);
      return;
    }
    await onSignedIn();
  }

  function fillInDemoAccount(email: string) {
    form.reset({ email, password: 'any password works', isRemembered: false });
  }

  return (
    <form onSubmit={form.handleSubmit(signIn)} noValidate className="flex flex-col gap-5">
      {demoAccounts && (
        <Alert variant="info" title="This is a demo">
          <p>Choose a role to fill in its account. Any password works.</p>
          <div role="group" aria-label="Demo accounts" className="mt-2 flex flex-wrap gap-2">
            {USER_ROLES.map((role) => (
              <Button
                key={role}
                variant="outline"
                size="sm"
                onClick={() => fillInDemoAccount(demoAccounts[role].email)}
                type="button"
              >
                {getRoleLabel(role)}
              </Button>
            ))}
          </div>
        </Alert>
      )}
      <FormError control={form.control} />
      <TextField
        control={form.control}
        name="email"
        label="Email address"
        type="email"
        autoComplete="username"
      />
      <PasswordField
        control={form.control}
        name="password"
        label="Password"
        autoComplete="current-password"
      />
      <CheckboxField control={form.control} name="isRemembered" label="Keep me signed in" />
      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Signing in" size="lg">
        Sign in
      </SubmitButton>
    </form>
  );
}
