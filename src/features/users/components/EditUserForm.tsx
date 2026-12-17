import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm, useFormState, useWatch } from 'react-hook-form';

import { FormError } from '@/components/forms/FormError';
import { RadioGroupField } from '@/components/forms/RadioGroupField';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { TextareaField } from '@/components/forms/TextareaField';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import type { Session } from '@/features/auth';
import { applyApiError } from '@/lib/forms/applyApiError';
import { pickDirtyValues } from '@/lib/forms/pickDirtyValues';

import { updateUserSchema } from '../schemas/user-form.schema';
import type { UpdateUserFormValues, User, UserChanges } from '../types/user.types';
import {
  getAssignableRoleOptions,
  USER_ROLE_OPTIONS,
  USER_STATUS_OPTIONS,
} from '../utils/user-options';

import { UserDetailsFields } from './UserDetailsFields';

interface EditUserFormProps {
  user: User;
  currentUser: Session['user'];
  /** Rejects when the server does not accept the changes. The form then shows the reason. */
  onSubmit: (changes: UserChanges) => Promise<void>;
  onCancel: () => void;
}

function toFormValues(user: User): UpdateUserFormValues {
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    startDate: user.startDate,
    accessExpiresOn: user.accessExpiresOn ?? '',
    notes: user.notes,
    status: user.status,
    suspensionReason: user.suspensionReason ?? '',
  };
}

export function EditUserForm({ user, currentUser, onSubmit, onCancel }: EditUserFormProps) {
  const isOwnAccount = user.id === currentUser.id;
  const form = useForm({
    resolver: zodResolver(updateUserSchema),
    defaultValues: toFormValues(user),
  });
  const { isSubmitting, dirtyFields } = useFormState({ control: form.control });
  const status = useWatch({ control: form.control, name: 'status' });

  async function submitChanges(values: UserChanges) {
    // A reason without its status makes no sense, so the server always receives both. The field keeps
    // its text while it is hidden, and that text does not count.
    const isReasonDirty = values.status === 'suspended' && dirtyFields.suspensionReason;
    const isSuspensionDirty = dirtyFields.status ?? isReasonDirty;
    const changes = pickDirtyValues(values, {
      ...dirtyFields,
      status: isSuspensionDirty,
      suspensionReason: isSuspensionDirty,
    });

    if (Object.keys(changes).length === 0) {
      onCancel();
      return;
    }

    try {
      await onSubmit(changes);
    } catch (error) {
      applyApiError(form, error);
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(submitChanges)} noValidate className="flex flex-col gap-5">
        <FormError control={form.control} />
        <UserDetailsFields
          roleOptions={
            isOwnAccount ? USER_ROLE_OPTIONS : getAssignableRoleOptions(currentUser.role)
          }
          isOwnAccount={isOwnAccount}
        />
        <RadioGroupField
          control={form.control}
          name="status"
          label="Status"
          description={isOwnAccount ? 'Nobody can change their own status.' : undefined}
          options={USER_STATUS_OPTIONS}
          disabled={isOwnAccount}
        />
        {status === 'suspended' && (
          <TextareaField
            control={form.control}
            name="suspensionReason"
            label="Reason for the suspension"
            description="Only people who manage users can see this."
            rows={2}
          />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isSubmitting} type="button">
            Cancel
          </Button>
          <SubmitButton isSubmitting={isSubmitting} pendingLabel="Saving changes">
            Save changes
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormProvider>
  );
}
