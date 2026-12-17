import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import type { FieldValues } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import type { FormFieldBaseProps } from './form-field.types';
import { FormField } from './FormField';
import { useFieldController } from './useFieldController';

interface PasswordFieldProps<
  TFieldValues extends FieldValues,
  TTransformedValues,
> extends FormFieldBaseProps<TFieldValues, TTransformedValues, string> {
  /** Tells password managers whether to fill in a saved password or to suggest a new one. */
  autoComplete: 'current-password' | 'new-password';
}

export function PasswordField<TFieldValues extends FieldValues, TTransformedValues>({
  control,
  name,
  label,
  description,
  disabled,
  dependents,
  autoComplete,
}: PasswordFieldProps<TFieldValues, TTransformedValues>) {
  const { field, error } = useFieldController({ control, name, dependents });
  const [isVisible, setIsVisible] = useState(false);
  const ToggleIcon = isVisible ? EyeOffIcon : EyeIcon;

  return (
    <FormField label={label} description={description} error={error} isDisabled={disabled}>
      {(controlProps) => (
        <div className="relative">
          <Input
            type={isVisible ? 'text' : 'password'}
            autoComplete={autoComplete}
            disabled={disabled}
            className="pr-11"
            {...field}
            {...controlProps}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            disabled={disabled}
            className="absolute top-1/2 right-0.5 -translate-y-1/2 text-muted-foreground active:not-aria-[haspopup]:-translate-y-1/2"
            aria-label={`${isVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onClick={() => setIsVisible(!isVisible)}
          >
            <ToggleIcon />
          </Button>
        </div>
      )}
    </FormField>
  );
}
