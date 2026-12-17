import { useFormState, type Control, type FieldValues } from 'react-hook-form';

import { Alert } from '@/components/feedback/Alert';

interface FormErrorProps<TFieldValues extends FieldValues, TTransformedValues> {
  control: Control<TFieldValues, unknown, TTransformedValues>;
}

/** Someone who has just pressed the button of a long form cannot see what appears above it. */
function bringIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({ block: 'nearest' });
}

/** Shows why a submission failed when the reason belongs to no single field. See applyApiError. */
export function FormError<TFieldValues extends FieldValues, TTransformedValues>({
  control,
}: FormErrorProps<TFieldValues, TTransformedValues>) {
  const { errors } = useFormState({ control });
  const message = errors.root?.server?.message;

  if (!message) return null;

  return (
    <div ref={bringIntoView}>
      <Alert variant="destructive" isAnnounced>
        {message}
      </Alert>
    </div>
  );
}
