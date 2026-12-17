import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';

import { ApiError, getErrorMessage } from '@/lib/api/errors';

/**
 * Shows a failed submission in the form: next to the fields the server complained about, or above
 * the form when the error is about something else. The first reported field receives focus.
 */
export function applyApiError<TFieldValues extends FieldValues, TContext, TTransformedValues>(
  form: UseFormReturn<TFieldValues, TContext, TTransformedValues>,
  error: unknown,
): void {
  const fieldErrors = Object.entries(error instanceof ApiError ? error.fieldErrors : {});
  const formFields = Object.keys(form.getValues());
  const knownErrors = fieldErrors.filter(([name]) => formFields.includes(name));
  const otherErrors = fieldErrors.filter(([name]) => !formFields.includes(name));

  if (knownErrors.length === 0 || otherErrors.length > 0) {
    const message = otherErrors.flatMap(([, messages]) => messages).join(' ');
    form.setError('root.server', { message: message || getErrorMessage(error) });
  }

  knownErrors.forEach(([name, messages], index) => {
    form.setError(
      name as FieldPath<TFieldValues>, // Checked against the form's own field names above.
      { type: 'server', message: messages.join(' ') },
      { shouldFocus: index === 0 },
    );
  });
}
