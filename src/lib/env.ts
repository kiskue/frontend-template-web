import { parseEnv } from './env.schema';

/** Typed settings. Everything in here ends up in the public bundle, so it must never be a secret. */
export const env = parseEnv({ ...import.meta.env });
