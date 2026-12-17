import type { FieldValues } from 'react-hook-form';

import {
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

import type { FieldOption, FormFieldBaseProps } from './form-field.types';
import { useFieldController } from './useFieldController';
import { useFormControlProps } from './useFormControlProps';

interface RadioGroupFieldProps<
  TFieldValues extends FieldValues,
  TTransformedValues,
> extends FormFieldBaseProps<TFieldValues, TTransformedValues, string> {
  options: readonly FieldOption[];
}

export function RadioGroupField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
  options,
}: RadioGroupFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });
  const { controlProps, descriptionId, errorId } = useFormControlProps({ description, error });
  const legendId = `${controlProps.id}-legend`;

  return (
    <FieldSet data-invalid={error !== undefined}>
      <FieldLegend id={legendId}>{label}</FieldLegend>
      {description && (
        <FieldDescription id={descriptionId} className="-mt-3">
          {description}
        </FieldDescription>
      )}
      <RadioGroup
        value={field.value}
        onValueChange={field.onChange}
        onBlur={field.onBlur}
        disabled={disabled}
        aria-labelledby={legendId}
        // Far enough from each other for a finger.
        className="pointer-coarse:gap-6"
        {...controlProps}
      >
        {options.map((option, index) => {
          const optionId = `${controlProps.id}-${option.value}`;

          return (
            <div
              key={option.value}
              data-disabled={disabled}
              className="group/field flex items-start gap-3"
            >
              <RadioGroupItem
                // React Hook Form moves the focus here when the field is invalid.
                ref={index === 0 ? field.ref : undefined}
                id={optionId}
                value={option.value}
                aria-describedby={option.description ? `${optionId}-hint` : undefined}
                className="mt-0.5"
              />
              <FieldContent>
                <FieldLabel htmlFor={optionId} className="font-normal">
                  {option.label}
                </FieldLabel>
                {option.description && (
                  <FieldDescription id={`${optionId}-hint`}>{option.description}</FieldDescription>
                )}
              </FieldContent>
            </div>
          );
        })}
      </RadioGroup>
      <FieldError id={errorId}>{error}</FieldError>
    </FieldSet>
  );
}
