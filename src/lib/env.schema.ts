import { z } from 'zod';

// Zod tests once whether it may generate code for its schemas. The Content-Security-Policy forbids
// that, so every visit would count as a violation. This file creates the first schema of the app.
z.config({ jitless: true });

/**
 * A path on this server, or a full address with encryption. Without it, everyone between the browser
 * and the server can read along, so "http://" is only for a server on your own computer.
 */
const API_ADDRESS_PATTERN = /^(\/(?!\/)|https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$))/;

const envSchema = z.object({
  VITE_APP_NAME: z.string().trim().min(1).default('Groundwork'),
  VITE_API_BASE_URL: z
    .string()
    .regex(API_ADDRESS_PATTERN, 'Use a path such as "/api" or a URL that starts with "https://"')
    .default('/api'),
  VITE_API_TIMEOUT_MS: z.coerce.number().int().min(1000).default(15_000),
  VITE_ENABLE_API_MOCKING: z.enum(['true', 'false']).default('false'),
  VITE_PRODUCTION_URL: z
    .url({ protocol: /^https$/, error: 'Use a full address such as "https://app.example.com"' })
    .optional(),
});

export interface Env {
  appName: string;
  apiBaseUrl: string;
  apiTimeoutMs: number;
  isApiMockingEnabled: boolean;
  /** Where the real app runs, or null when nobody said so. Every other address is a test system. */
  productionOrigin: string | null;
}

/**
 * Turns environment variables into typed settings, or throws an error that lists every problem.
 * vite.config.ts calls it too, so a wrong value stops the build instead of breaking the page.
 */
export function parseEnv(variables: Record<string, unknown>): Env {
  // CI systems pass variables that nobody defined as empty strings.
  const definedVariables = Object.fromEntries(
    Object.entries(variables).filter(([, value]) => value !== ''),
  );
  const result = envSchema.safeParse(definedVariables);

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }

  const productionUrl = result.data.VITE_PRODUCTION_URL;

  return {
    appName: result.data.VITE_APP_NAME,
    apiBaseUrl: result.data.VITE_API_BASE_URL,
    apiTimeoutMs: result.data.VITE_API_TIMEOUT_MS,
    isApiMockingEnabled: result.data.VITE_ENABLE_API_MOCKING === 'true',
    productionOrigin: productionUrl ? new URL(productionUrl).origin : null,
  };
}
