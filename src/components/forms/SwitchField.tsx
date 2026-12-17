import type { FieldValues } from 'react-hook-form';

import { Switch } from '@/components/ui/switch';

import type { FormFieldBaseProps } from './form-field.types';
import { ToggleField } from './ToggleField';
import { useFieldController } from './useFieldController';

type SwitchFieldProps<TFieldValues extends FieldValues, TTransformedValues> = FormFieldBaseProps<
  TFieldValues,
  TTransformedValues,
  boolean
>;

/** For turning something on or off. */
export function SwitchField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
}: SwitchFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });

  return (
    <ToggleField label={label} description={description} error={error} isDisabled={disabled}>
      {(controlProps) => (
        <Switch
          ref={field.ref}
          checked={field.value}
          onCheckedChange={field.onChange}
          onBlur={field.onBlur}
          disabled={disabled}
          {...controlProps}
        />
      )}
    </ToggleField>
  );
}
