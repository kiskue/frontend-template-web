import type { FieldValues } from 'react-hook-form';

import { Checkbox } from '@/components/ui/checkbox';

import type { FormFieldBaseProps } from './form-field.types';
import { ToggleField } from './ToggleField';
import { useFieldController } from './useFieldController';

type CheckboxFieldProps<TFieldValues extends FieldValues, TTransformedValues> = FormFieldBaseProps<
  TFieldValues,
  TTransformedValues,
  boolean
>;

/** For a choice that takes effect when the form is submitted. */
export function CheckboxField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
}: CheckboxFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });

  return (
    <ToggleField label={label} description={description} error={error} isDisabled={disabled}>
      {(controlProps) => (
        <Checkbox
          ref={field.ref}
          checked={field.value}
          onCheckedChange={field.onChange}
          onBlur={field.onBlur}
          disabled={disabled}
          className="mt-0.5"
          {...controlProps}
        />
      )}
    </ToggleField>
  );
}
