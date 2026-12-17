import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormState } from 'react-hook-form';

import { FormError } from '@/components/forms/FormError';
import { PasswordField } from '@/components/forms/PasswordField';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { applyApiError } from '@/lib/forms/applyApiError';

import { useResetPassword } from '../hooks/useResetPassword';
import { MIN_PASSWORD_LENGTH } from '../schemas/new-password.schema';
import { resetPasswordSchema } from '../schemas/password-reset.schema';
import type { ResetPasswordValues } from '../types/auth.types';

interface ResetPasswordFormProps {
  /** From the link in the email. It proves that the person can read the mailbox of the account. */
  token: string;
  /** Opens the sign-in page. The new password does not sign anyone in by itself. */
  leavePage: () => Promise<void>;
}

export function ResetPasswordForm({ token, leavePage }: ResetPasswordFormProps) {
  const resetPassword = useResetPassword(leavePage);
  const form = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', passwordConfirmation: '' },
  });
  const { isSubmitting } = useFormState({ control: form.control });

  async function savePassword({ password }: ResetPasswordValues) {
    try {
      await resetPassword.mutateAsync({ token, password });
    } catch (error) {
      applyApiError(form, error);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(savePassword)} noValidate className="flex flex-col gap-5">
      <FormError control={form.control} />
      <PasswordField
        control={form.control}
        name="password"
        label="New password"
        description={`At least ${MIN_PASSWORD_LENGTH} characters. A few unrelated words work well.`}
        autoComplete="new-password"
        dependents={['passwordConfirmation']}
      />
      <PasswordField
        control={form.control}
        name="passwordConfirmation"
        label="Repeat password"
        autoComplete="new-password"
      />
      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Saving password" size="lg">
        Save password
      </SubmitButton>
    </form>
  );
}
