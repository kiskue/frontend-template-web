import { env } from '@/lib/env';

import { ApiError, createHttpError } from './errors';
import type {
  ApiClient,
  ApiClientConfig,
  ApiPath,
  QueryParams,
  RequestOptionsWithBody,
  ResponseSchema,
} from './types';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** The schema for endpoints whose response body does not matter, such as 204 No Content. */
export const noContent: ResponseSchema<void> = { parse: () => undefined };

function buildUrl(baseUrl: string, path: ApiPath, params: QueryParams = {}): URL {
  // A relative base URL is resolved against the page, an absolute one ignores the second argument.
  const url = new URL(`${baseUrl.replace(/\/+$/, '')}${path}`, window.location.origin);

  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null && item !== '') {
        url.searchParams.append(key, String(item));
      }
    }
  }

  return url;
}

function serializeBody(body: unknown): { body?: BodyInit; headers: Record<string, string> } {
  if (body === undefined) return { headers: {} };

  // The browser sets the content type itself, including the multipart boundary.
  if (body instanceof FormData || body instanceof Blob) return { body, headers: {} };

  return { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } };
}

async function readBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get('Content-Type') ?? '';

  if (/[/+]json\b/.test(contentType)) {
    const text = await response.text();
    return text === '' ? undefined : (JSON.parse(text) as unknown);
  }
  if (contentType === '' || contentType.startsWith('text/')) return response.text();

  return response.blob();
}

/** The status says more than a broken explanation, so it must not get lost together with it. */
async function readErrorBody(response: Response, callerSignal?: AbortSignal): Promise<unknown> {
  try {
    return await readBody(response);
  } catch (error) {
    if (callerSignal?.aborted) throw error;

    return undefined;
  }
}

function parseBody<TResponse>(
  request: string,
  body: unknown,
  schema: ResponseSchema<TResponse>,
): TResponse {
  try {
    return schema.parse(body);
  } catch (cause) {
    throw createInvalidResponseError(request, cause);
  }
}

function createInvalidResponseError(request: string, cause: unknown): ApiError {
  // Names the fields that do not fit. The page cannot do that, because it talks to everybody.
  if (import.meta.env.DEV)
    console.error(`The answer to ${request} does not fit its schema.`, cause);

  return new ApiError({
    kind: 'invalid-response',
    message: 'The server sent an answer this app does not understand. Reload the page.',
    cause,
  });
}

/** Creates a client for one API. Most apps only need the `apiClient` below. */
export function createApiClient(config: ApiClientConfig): ApiClient {
  async function request<TResponse>(
    method: HttpMethod,
    path: ApiPath,
    options: RequestOptionsWithBody<TResponse>,
  ): Promise<TResponse> {
    const { schema, params, signal: callerSignal, timeoutMs = config.timeoutMs } = options;
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const signal = callerSignal ? AbortSignal.any([callerSignal, timeoutSignal]) : timeoutSignal;
    const { body, headers: bodyHeaders } = serializeBody(options.body);

    try {
      const response = await fetch(buildUrl(config.baseUrl, path, params), {
        method,
        body,
        signal,
        credentials: config.credentials ?? 'same-origin',
        // TanStack Query keeps the answers in memory. The browser would save them on the disk, where
        // they would still be after signing out.
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          ...bodyHeaders,
          ...(await config.getHeaders?.()),
          ...options.headers,
        },
      });

      if (!response.ok) {
        throw createHttpError(response.status, await readErrorBody(response, callerSignal));
      }

      return parseBody(`${method} ${path}`, await readBody(response), schema);
    } catch (error) {
      // A cancelled request is not a failure. TanStack Query recognizes the original error.
      if (error instanceof ApiError || callerSignal?.aborted) throw error;
      if (error instanceof SyntaxError) {
        throw createInvalidResponseError(`${method} ${path}`, error);
      }
      if (timeoutSignal.aborted) {
        throw new ApiError({
          kind: 'timeout',
          message: 'The server took too long to answer. Try again.',
          cause: error,
        });
      }
      throw new ApiError({
        kind: 'network',
        message: 'The server could not be reached. Check your connection and try again.',
        cause: error,
      });
    }
  }

  return {
    get: (path, options) => request('GET', path, options),
    post: (path, options) => request('POST', path, options),
    put: (path, options) => request('PUT', path, options),
    patch: (path, options) => request('PATCH', path, options),
    delete: (path, options) => request('DELETE', path, options),
  };
}

export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  timeoutMs: env.apiTimeoutMs,
});
