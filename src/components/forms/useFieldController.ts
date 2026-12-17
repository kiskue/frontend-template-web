import { useController, type FieldPathByValue, type FieldValues } from 'react-hook-form';

import type { FormFieldBaseProps } from './form-field.types';

type FieldControllerOptions<TFieldValues extends FieldValues, TTransformedValues, TValue> = Pick<
  FormFieldBaseProps<TFieldValues, TTransformedValues, TValue>,
  'control' | 'name' | 'dependents'
>;

/** Connects a field component to React Hook Form. Only the field itself renders when it changes. */
export function useFieldController<TFieldValues extends FieldValues, TTransformedValues, TValue>({
  control,
  name,
  dependents,
}: FieldControllerOptions<TFieldValues, TTransformedValues, TValue>) {
  const { field, fieldState } = useController<
    TFieldValues,
    FieldPathByValue<TFieldValues, TValue>,
    TTransformedValues
  >({ control, name, rules: { deps: dependents } });

  return { field, error: fieldState.error?.message };
}
