import type { z } from 'zod';

/**
 * Validates saved state before a store uses it. localStorage can hold values from an older release,
 * and anyone can edit it. Invalid state is ignored, so the store starts with its defaults.
 */
export function mergePersistedState<TState extends object, TPersisted extends Partial<TState>>(
  schema: z.ZodType<TPersisted>,
) {
  return (persistedState: unknown, currentState: TState): TState => {
    const result = schema.safeParse(persistedState);

    return result.success ? { ...currentState, ...result.data } : currentState;
  };
}
