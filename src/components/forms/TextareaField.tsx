import type { FieldValues } from 'react-hook-form';

import { Textarea } from '@/components/ui/textarea';

import type { FormFieldBaseProps } from './form-field.types';
import { FormField } from './FormField';
import { useFieldController } from './useFieldController';

interface TextareaFieldProps<
  TFieldValues extends FieldValues,
  TTransformedValues,
> extends FormFieldBaseProps<TFieldValues, TTransformedValues, string> {
  isOptional?: boolean;
  rows?: number;
}

export function TextareaField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
  isOptional,
  rows = 3,
}: TextareaFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });

  return (
    <FormField
      label={label}
      description={description}
      error={error}
      isDisabled={disabled}
      isOptional={isOptional}
    >
      {(controlProps) => <Textarea rows={rows} disabled={disabled} {...field} {...controlProps} />}
    </FormField>
  );
}
