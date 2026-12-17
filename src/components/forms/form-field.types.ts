import type { Control, FieldPath, FieldPathByValue, FieldValues } from 'react-hook-form';

/**
 * The props every form field has in common. `TValue` limits `name` to fields that hold the right
 * kind of value, so `<CheckboxField name="email" />` does not compile.
 */
export interface FormFieldBaseProps<TFieldValues extends FieldValues, TTransformedValues, TValue> {
  control: Control<TFieldValues, unknown, TTransformedValues>;
  name: FieldPathByValue<TFieldValues, TValue>;
  label: string;
  description?: string;
  disabled?: boolean;
  /**
   * Fields with a rule that looks at this one, such as a password confirmation. They are checked
   * again when this field changes, so their error message does not outlive its reason.
   */
  dependents?: FieldPath<TFieldValues>[];
}

/** One choice in a select or a radio group. */
export interface FieldOption<TValue extends string = string> {
  value: TValue;
  label: string;
  description?: string;
}
