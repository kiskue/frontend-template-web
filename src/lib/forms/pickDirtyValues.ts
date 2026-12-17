/**
 * Keeps only the values that were changed in the form. Sending all of them would undo what someone
 * else has changed since the form was opened.
 */
export function pickDirtyValues<TValues extends object>(
  values: TValues,
  dirtyFields: Partial<Record<keyof TValues, unknown>>,
): Partial<TValues> {
  return Object.fromEntries(
    Object.entries(values).filter(([name]) => dirtyFields[name as keyof TValues]),
  ) as Partial<TValues>;
}
