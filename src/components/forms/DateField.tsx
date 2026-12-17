import type { SyntheticEvent } from 'react';
import type { FieldValues } from 'react-hook-form';

import { Input } from '@/components/ui/input';

import type { FormFieldBaseProps } from './form-field.types';
import { FormField } from './FormField';
import { useFieldController } from './useFieldController';

/** The value of a date that is only half typed. It is no date, so every date schema refuses it. */
const INCOMPLETE_DATE = 'incomplete';

/** Browsers report a date with a missing part as empty, as if nobody had typed anything. */
function readDate({ validity, value }: HTMLInputElement): string {
  return validity.badInput ? INCOMPLETE_DATE : value;
}

interface DateFieldProps<
  TFieldValues extends FieldValues,
  TTransformedValues,
> extends FormFieldBaseProps<TFieldValues, TTransformedValues, string> {
  isOptional?: boolean;
  /** The first and last day the picker offers, as YYYY-MM-DD. Validate them in the schema as well. */
  min?: string;
  max?: string;
}

/**
 * A date picker. It uses the browser's own one, which is keyboard accessible, speaks the language of
 * the device and opens the familiar picker on phones. The value is YYYY-MM-DD, empty, or a word that
 * no schema accepts while the date is incomplete.
 */
export function DateField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
  isOptional,
  min,
  max,
}: DateFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });

  function updateValue(event: SyntheticEvent<HTMLInputElement>) {
    const date = readDate(event.currentTarget);
    if (date !== field.value) field.onChange(date);
  }

  return (
    <FormField
      label={label}
      description={description}
      error={error}
      isDisabled={disabled}
      isOptional={isOptional}
    >
      {(controlProps) => (
        <Input
          type="date"
          min={min}
          max={max}
          disabled={disabled}
          className="appearance-none"
          {...field}
          {...controlProps}
          value={field.value === INCOMPLETE_DATE ? '' : field.value}
          onChange={updateValue}
          // Browsers announce no change while the date is incomplete.
          onKeyUp={updateValue}
          onBlur={(event) => {
            updateValue(event);
            field.onBlur();
          }}
        />
      )}
    </FormField>
  );
}
