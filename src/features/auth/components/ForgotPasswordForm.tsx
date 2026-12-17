import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm, useFormState } from 'react-hook-form';

import { Alert } from '@/components/feedback/Alert';
import { FormError } from '@/components/forms/FormError';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { TextField } from '@/components/forms/TextField';
import { applyApiError } from '@/lib/forms/applyApiError';

import { authService } from '../api/auth.api';
import { forgotPasswordSchema } from '../schemas/password-reset.schema';
import type { ForgotPasswordValues } from '../types/auth.types';

/** Asks for an email with a link. It stays open, so that someone can correct a mistyped address. */
export function ForgotPasswordForm() {
  const request = useMutation({ mutationFn: authService.requestPasswordReset });
  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const { isSubmitting } = useFormState({ control: form.control });

  async function sendLink({ email }: ForgotPasswordValues) {
    try {
      await request.mutateAsync(email);
    } catch (error) {
      applyApiError(form, error);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(sendLink)} noValidate className="flex flex-col gap-5">
      <FormError control={form.control} />
      {request.isSuccess && (
        <Alert variant="success" title="Check your inbox" isAnnounced>
          {/* Never says whether there is an account. Strangers could use that to collect addresses. */}
          <p>
            If there is an account for {request.variables}, we have sent you a link to choose a new
            password. It works only for a short time.
          </p>
        </Alert>
      )}
      <TextField
        control={form.control}
        name="email"
        label="Email address"
        type="email"
        autoComplete="username"
      />
      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Sending link" size="lg">
        Send link
      </SubmitButton>
    </form>
  );
}
