import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormState } from 'react-hook-form';

import { FormError } from '@/components/forms/FormError';
import { PasswordField } from '@/components/forms/PasswordField';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { TextField } from '@/components/forms/TextField';
import { applyApiError } from '@/lib/forms/applyApiError';

import { useRegister } from '../hooks/useRegister';
import { MIN_PASSWORD_LENGTH } from '../schemas/new-password.schema';
import { registrationSchema } from '../schemas/registration.schema';
import type { RegistrationValues } from '../types/auth.types';

interface RegistrationFormProps {
  /** The button stays in its pending state until this has finished. */
  onRegistered: () => void | Promise<void>;
}

export function RegistrationForm({ onRegistered }: RegistrationFormProps) {
  const registration = useRegister();
  const form = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      passwordConfirmation: '',
    },
  });
  const { isSubmitting } = useFormState({ control: form.control });

  async function createAccount({ name, email, password }: RegistrationValues) {
    try {
      await registration.mutateAsync({ name, email, password });
    } catch (error) {
      applyApiError(form, error);
      return;
    }
    await onRegistered();
  }

  return (
    <form onSubmit={form.handleSubmit(createAccount)} noValidate className="flex flex-col gap-5">
      <FormError control={form.control} />
      <TextField control={form.control} name="name" label="Full name" autoComplete="name" />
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
      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Creating account" size="lg">
        Create account
      </SubmitButton>
    </form>
  );
}
