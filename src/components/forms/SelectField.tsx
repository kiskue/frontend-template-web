import type { FieldValues } from 'react-hook-form';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import type { FieldOption, FormFieldBaseProps } from './form-field.types';
import { FormField } from './FormField';
import { useFieldController } from './useFieldController';

interface SelectFieldProps<
  TFieldValues extends FieldValues,
  TTransformedValues,
> extends FormFieldBaseProps<TFieldValues, TTransformedValues, string> {
  options: readonly FieldOption[];
  placeholder?: string;
}

/** For five or more options, or when space is tight. Use a RadioGroupField for fewer. */
export function SelectField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
  options,
  placeholder = 'Choose an option',
}: SelectFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });

  return (
    <FormField label={label} description={description} error={error} isDisabled={disabled}>
      {(controlProps) => (
        <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
          <SelectTrigger ref={field.ref} onBlur={field.onBlur} className="w-full" {...controlProps}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
