import { useId } from 'react';

/** Spread these on a control. They connect it to its label, its hint and its error message. */
export interface FormControlProps {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

interface FormControlMessages {
  description?: string;
  error?: string;
}

/** Creates the ids of one field, and the attributes that link its parts for assistive technology. */
export function useFormControlProps({ description, error }: FormControlMessages) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(' ');
  const controlProps: FormControlProps = {
    id,
    'aria-describedby': describedBy || undefined,
    'aria-invalid': error ? true : undefined,
  };

  return { controlProps, descriptionId, errorId };
}
