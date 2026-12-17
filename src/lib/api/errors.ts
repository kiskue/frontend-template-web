import { z } from 'zod';

/**
 * - http: the server answered with an error status
 * - network: no answer arrived (offline, DNS, CORS)
 * - timeout: the answer took longer than allowed
 * - invalid-response: the answer did not match the expected schema
 */
export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'invalid-response';

/** Validation messages from the server, by field name. */
export type FieldErrors = Record<string, string[]>;

interface ApiErrorOptions {
  kind: ApiErrorKind;
  /** Shown to people as is. Keep technical details in `cause`. */
  message: string;
  status?: number;
  code?: string;
  fieldErrors?: FieldErrors;
  cause?: unknown;
}

/** The only error type that leaves the API layer, whatever went wrong underneath. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  /** Machine-readable reason from the server, such as "email_taken". */
  readonly code: string | undefined;
  readonly fieldErrors: FieldErrors;

  constructor({ kind, message, status, code, fieldErrors = {}, cause }: ApiErrorOptions) {
    super(message, { cause });
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

/**
 * Problem details (RFC 9457), the standard format for errors from HTTP APIs. Every part is optional,
 * and a part in another format does not make the others useless.
 */
const problemDetailsSchema = z
  .object({
    title: z.string().optional().catch(undefined),
    detail: z.string().optional().catch(undefined),
    code: z.string().optional().catch(undefined),
    errors: z.record(z.string(), z.array(z.string())).optional().catch(undefined),
  })
  // Proxies and crashed servers answer with HTML or nothing at all.
  .catch({});

const MESSAGE_BY_STATUS: Record<number, string> = {
  400: 'The server did not accept this request.',
  401: 'Your session has ended. Sign in again.',
  403: 'You do not have permission to do this.',
  404: 'This item does not exist or was deleted.',
  409: 'Someone else changed this item. Reload it and try again.',
  413: 'This file is too large.',
  422: 'Some values are not valid. Check the form and try again.',
  429: 'Too many requests. Wait a minute, then try again.',
};

const SERVER_FAILURE_MESSAGE = 'The server had a problem. Try again in a few minutes.';
const UNEXPECTED_ERROR_MESSAGE = 'Something unexpected happened. Reload the page and try again.';

export function createHttpError(status: number, body: unknown): ApiError {
  const problem = problemDetailsSchema.parse(body);
  // The text of a 5xx answer is written for developers and can reveal how the server works.
  const serverMessage = status < 500 ? (problem.detail ?? problem.title) : undefined;

  return new ApiError({
    kind: 'http',
    message: serverMessage ?? MESSAGE_BY_STATUS[status] ?? SERVER_FAILURE_MESSAGE,
    status,
    code: problem.code,
    fieldErrors: problem.errors,
    cause: body,
  });
}

/** Returns a message that is safe to show for any thrown value. */
export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : UNEXPECTED_ERROR_MESSAGE;
}

export function hasStatus(error: unknown, status: number): boolean {
  return error instanceof ApiError && error.status === status;
}
