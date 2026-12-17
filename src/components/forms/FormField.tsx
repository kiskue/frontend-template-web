import type { ReactNode } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';

import { useFormControlProps, type FormControlProps } from './useFormControlProps';

interface FormFieldProps {
  label: string;
  description?: string;
  error?: string;
  isDisabled?: boolean;
  isOptional?: boolean;
  children: (controlProps: FormControlProps) => ReactNode;
}

/** The layout of most fields: label, control, hint and error message below each other. */
export function FormField({
  label,
  description,
  error,
  isDisabled = false,
  isOptional = false,
  children,
}: FormFieldProps) {
  const { controlProps, descriptionId, errorId } = useFormControlProps({ description, error });

  return (
    <Field data-invalid={error !== undefined} data-disabled={isDisabled}>
      <FieldLabel htmlFor={controlProps.id}>
        {label}
        {isOptional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </FieldLabel>
      {children(controlProps)}
      {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
      <FieldError id={errorId}>{error}</FieldError>
    </Field>
  );
}
