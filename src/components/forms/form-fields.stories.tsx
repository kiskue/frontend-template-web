import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm, useFormState } from 'react-hook-form';
import { z } from 'zod';

import { ApiError } from '@/lib/api/errors';
import { applyApiError } from '@/lib/forms/applyApiError';
import preview from '@storybook-config/preview';

import { CheckboxField } from './CheckboxField';
import { DateField } from './DateField';
import { FormError } from './FormError';
import { PasswordField } from './PasswordField';
import { RadioGroupField } from './RadioGroupField';
import { SelectField } from './SelectField';
import { SubmitButton } from './SubmitButton';
import { SwitchField } from './SwitchField';
import { TextareaField } from './TextareaField';
import { TextField } from './TextField';

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  password: z.string().min(12, 'Use at least 12 characters'),
  role: z.string().min(1, 'Choose a role'),
  status: z.enum(['active', 'invited'], 'Choose a status'),
  startDate: z.iso.date('Choose a date'),
  notes: z.string(),
  isInvitationSent: z.boolean(),
  isAccepted: z.literal(true, 'Tick this box to continue'),
});

type ProfileValues = z.input<typeof profileSchema>;

const FILLED_IN: ProfileValues = {
  name: 'Ada Lovelace',
  password: 'correct horse battery',
  role: 'editor',
  status: 'active',
  startDate: '2026-03-01',
  notes: '',
  isInvitationSent: true,
  isAccepted: true,
};

const EMPTY = { name: '', password: '', role: '', startDate: '', notes: '' };

interface ProfileFormProps {
  defaultValues?: Partial<ProfileValues>;
  /** Submits the form right away, to show what happens next. */
  isSubmittedAtOnce?: boolean;
  isDisabled?: boolean;
  onSubmit?: () => Promise<void>;
}

/** Every field once, connected to one form the way a feature does it. */
function ProfileForm({
  defaultValues = FILLED_IN,
  isSubmittedAtOnce = false,
  isDisabled = false,
  onSubmit = () => Promise.resolve(),
}: ProfileFormProps) {
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues });
  const { control } = form;
  const { isSubmitting } = useFormState({ control });

  const submit = form.handleSubmit(async () => {
    try {
      await onSubmit();
    } catch (error) {
      applyApiError(form, error);
    }
  });

  useEffect(() => {
    if (isSubmittedAtOnce) void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Once, when the story opens.
  }, []);

  return (
    <form onSubmit={submit} noValidate className="flex max-w-md flex-col gap-5">
      <FormError control={control} />
      <TextField
        control={control}
        name="name"
        label="Full name"
        description="As it appears on documents."
        disabled={isDisabled}
      />
      <PasswordField
        control={control}
        name="password"
        label="Password"
        autoComplete="new-password"
        disabled={isDisabled}
      />
      <SelectField
        control={control}
        name="role"
        label="Role"
        placeholder="Choose a role"
        disabled={isDisabled}
        options={[
          { value: 'admin', label: 'Admin' },
          { value: 'editor', label: 'Editor' },
          { value: 'viewer', label: 'Viewer' },
        ]}
      />
      <RadioGroupField
        control={control}
        name="status"
        label="Status"
        disabled={isDisabled}
        options={[
          { value: 'active', label: 'Active', description: 'Can sign in.' },
          { value: 'invited', label: 'Invited', description: 'Has not signed in yet.' },
        ]}
      />
      <DateField control={control} name="startDate" label="Start date" disabled={isDisabled} />
      <TextareaField
        control={control}
        name="notes"
        label="Notes"
        isOptional
        disabled={isDisabled}
      />
      <SwitchField
        control={control}
        name="isInvitationSent"
        label="Email an invitation"
        disabled={isDisabled}
      />
      <CheckboxField
        control={control}
        name="isAccepted"
        label="I accept the terms"
        disabled={isDisabled}
      />
      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Saving" disabled={isDisabled}>
        Save
      </SubmitButton>
    </form>
  );
}

const meta = preview.meta({ component: ProfileForm });

export const FilledIn = meta.story();

export const Empty = meta.story({ args: { defaultValues: EMPTY } });

/** After a submission with problems, each message stands below its field and is read with it. */
export const WithErrors = meta.story({ args: { defaultValues: EMPTY, isSubmittedAtOnce: true } });

/** The button is blocked until the server has answered, so nothing is sent twice. */
export const Submitting = meta.story({
  args: { isSubmittedAtOnce: true, onSubmit: () => new Promise(() => undefined) },
});

/** A problem that belongs to no single field appears above the form. */
export const RejectedByTheServer = meta.story({
  args: {
    isSubmittedAtOnce: true,
    onSubmit: () =>
      Promise.reject(
        new ApiError({ kind: 'network', message: 'The server cannot be reached. Try again.' }),
      ),
  },
});

export const Disabled = meta.story({ args: { isDisabled: true } });

export const Phone = meta.story({ globals: { viewport: { value: 'mobile1' } } });

export const Dark = meta.story({
  args: { defaultValues: EMPTY, isSubmittedAtOnce: true },
  globals: { theme: 'dark' },
});
