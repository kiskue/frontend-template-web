import type { ComponentProps } from 'react';
import type { FieldValues } from 'react-hook-form';

import { Input } from '@/components/ui/input';

import type { FormFieldBaseProps } from './form-field.types';
import { FormField } from './FormField';
import { useFieldController } from './useFieldController';

type InputProps = Pick<
  ComponentProps<'input'>,
  'autoComplete' | 'inputMode' | 'maxLength' | 'placeholder' | 'spellCheck'
>;

interface TextFieldProps<TFieldValues extends FieldValues, TTransformedValues>
  extends FormFieldBaseProps<TFieldValues, TTransformedValues, string>, InputProps {
  type?: 'text' | 'email' | 'tel' | 'url';
  isOptional?: boolean;
}

export function TextField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
  isOptional,
  type = 'text',
  ...inputProps
}: TextFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });

  return (
    <FormField
      label={label}
      description={description}
      error={error}
      isDisabled={disabled}
      isOptional={isOptional}
    >
      {(controlProps) => (
        <Input type={type} disabled={disabled} {...inputProps} {...field} {...controlProps} />
      )}
    </FormField>
  );
}
