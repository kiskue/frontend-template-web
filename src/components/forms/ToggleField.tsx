import type { ReactNode } from 'react';

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field';

import { useFormControlProps, type FormControlProps } from './useFormControlProps';

interface ToggleFieldProps {
  label: string;
  description?: string;
  error?: string;
  isDisabled?: boolean;
  children: (controlProps: FormControlProps) => ReactNode;
}

/** The layout of a checkbox or switch: the control first, its label and hint beside it. */
export function ToggleField({
  label,
  description,
  error,
  isDisabled = false,
  children,
}: ToggleFieldProps) {
  const { controlProps, descriptionId, errorId } = useFormControlProps({ description, error });

  return (
    <Field orientation="horizontal" data-invalid={error !== undefined} data-disabled={isDisabled}>
      {children(controlProps)}
      <FieldContent>
        <FieldLabel htmlFor={controlProps.id} className="font-normal">
          {label}
        </FieldLabel>
        {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
        <FieldError id={errorId}>{error}</FieldError>
      </FieldContent>
    </Field>
  );
}
