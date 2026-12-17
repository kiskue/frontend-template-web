/** Paths are relative to the configured base URL, so a feature can never call another host. */
export type ApiPath = `/${string}`;

/** Anything that turns unknown data into a known type or throws. Every Zod schema qualifies. */
export interface ResponseSchema<TResponse> {
  parse: (body: unknown) => TResponse;
}

type QueryParamValue = string | number | boolean | null | undefined;

/** Empty values are left out of the URL. Arrays repeat the key: ?role=admin&role=editor. */
export type QueryParams = Record<string, QueryParamValue | readonly QueryParamValue[]>;

export interface RequestOptions<TResponse> {
  /** Describes the response. A body that does not match is reported as an error, not passed on. */
  schema: ResponseSchema<TResponse>;
  params?: QueryParams;
  headers?: Record<string, string>;
  /** Cancels the request. TanStack Query passes one to every query function. */
  signal?: AbortSignal;
  /** Overrides the default time limit, for example for a large upload. */
  timeoutMs?: number;
}

export interface RequestOptionsWithBody<TResponse> extends RequestOptions<TResponse> {
  /** Sent as JSON, except FormData and Blob, which are sent unchanged. */
  body?: unknown;
}

export interface ApiClient {
  get: <TResponse>(path: ApiPath, options: RequestOptions<TResponse>) => Promise<TResponse>;
  post: <TResponse>(
    path: ApiPath,
    options: RequestOptionsWithBody<TResponse>,
  ) => Promise<TResponse>;
  put: <TResponse>(path: ApiPath, options: RequestOptionsWithBody<TResponse>) => Promise<TResponse>;
  patch: <TResponse>(
    path: ApiPath,
    options: RequestOptionsWithBody<TResponse>,
  ) => Promise<TResponse>;
  delete: <TResponse>(
    path: ApiPath,
    options: RequestOptionsWithBody<TResponse>,
  ) => Promise<TResponse>;
}

export interface ApiClientConfig {
  /** A path on the same origin ("/api") or a full URL ("https://api.example.com/v1"). */
  baseUrl: string;
  timeoutMs: number;
  /** Use "include" to send cookies to an API on another origin. That API must allow it (CORS). */
  credentials?: RequestCredentials;
  /**
   * The hook for authentication schemes that need a header: a CSRF token, or a bearer token that
   * is kept in memory. Session cookies need nothing here.
   */
  getHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
}
