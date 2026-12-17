import { useFormContext, useFormState, useWatch } from 'react-hook-form';

import { DateField } from '@/components/forms/DateField';
import type { FieldOption } from '@/components/forms/form-field.types';
import { SelectField } from '@/components/forms/SelectField';
import { TextareaField } from '@/components/forms/TextareaField';
import { TextField } from '@/components/forms/TextField';

import type { CreateUserFormValues, UpdateUserFormValues } from '../types/user.types';
import { describeAdminChange, isAdminChange } from '../utils/role-change';

type SharedFormValues = Pick<
  CreateUserFormValues,
  keyof CreateUserFormValues & keyof UpdateUserFormValues
>;

interface UserDetailsFieldsProps {
  roleOptions: readonly FieldOption[];
  /** Nobody can change their own role or the end of their own access. */
  isOwnAccount?: boolean;
}

/** The fields that the create and the edit form have in common. Render it in a FormProvider. */
export function UserDetailsFields({ roleOptions, isOwnAccount = false }: UserDetailsFieldsProps) {
  const { control } = useFormContext<SharedFormValues>();
  const { defaultValues } = useFormState({ control });
  const role = useWatch({ control, name: 'role' });

  function describeRole() {
    if (isOwnAccount) return 'Nobody can change their own role.';

    return isAdminChange(defaultValues?.role ?? role, role) ? describeAdminChange(role) : undefined;
  }

  return (
    <>
      <TextField control={control} name="name" label="Full name" autoComplete="off" />
      <TextField
        control={control}
        name="email"
        label="Email address"
        type="email"
        autoComplete="off"
      />
      <SelectField
        control={control}
        name="role"
        label="Role"
        description={describeRole()}
        disabled={isOwnAccount}
        options={roleOptions}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <DateField
          control={control}
          name="startDate"
          label="Start date"
          dependents={['accessExpiresOn']}
        />
        <DateField
          control={control}
          name="accessExpiresOn"
          label="Access ends"
          description={
            isOwnAccount
              ? 'Nobody can change the end of their own access.'
              : 'The last day they can sign in.'
          }
          disabled={isOwnAccount}
          isOptional
        />
      </div>
      <TextareaField control={control} name="notes" label="Notes" isOptional />
    </>
  );
}
