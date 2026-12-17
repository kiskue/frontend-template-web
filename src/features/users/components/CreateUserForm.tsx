import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FormProvider, useForm, useFormState } from 'react-hook-form';

import { FormError } from '@/components/forms/FormError';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { SwitchField } from '@/components/forms/SwitchField';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import type { Session } from '@/features/auth';
import { applyApiError } from '@/lib/forms/applyApiError';
import { toCalendarDate } from '@/lib/utils/formatDate';

import { createUserSchema } from '../schemas/user-form.schema';
import type { CreateUserFormValues, NewUser } from '../types/user.types';
import { getAssignableRoleOptions } from '../utils/user-options';

import { UserDetailsFields } from './UserDetailsFields';

interface CreateUserFormProps {
  currentUser: Session['user'];
  /** Rejects when the server does not accept the user. The form then shows the reason. */
  onSubmit: (user: NewUser) => Promise<void>;
  onCancel: () => void;
}

export function CreateUserForm({ currentUser, onSubmit, onCancel }: CreateUserFormProps) {
  const [today] = useState(() => toCalendarDate(new Date()));
  const form = useForm<CreateUserFormValues, unknown, NewUser>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'viewer',
      startDate: today,
      accessExpiresOn: '',
      notes: '',
      isInvitationSent: true,
    },
  });
  const { isSubmitting } = useFormState({ control: form.control });

  async function submitUser(user: NewUser) {
    try {
      await onSubmit(user);
    } catch (error) {
      applyApiError(form, error);
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(submitUser)} noValidate className="flex flex-col gap-5">
        <FormError control={form.control} />
        <UserDetailsFields roleOptions={getAssignableRoleOptions(currentUser.role)} />
        <SwitchField
          control={form.control}
          name="isInvitationSent"
          label="Email an invitation"
          description="Without one, the user can sign in right away."
        />
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isSubmitting} type="button">
            Cancel
          </Button>
          <SubmitButton isSubmitting={isSubmitting} pendingLabel="Adding user">
            Add user
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormProvider>
  );
}
