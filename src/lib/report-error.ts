import { ApiError } from './api/errors';

/**
 * Receives the errors that break a page or a part of it. Connect a monitoring service here. Errors in
 * event handlers and promises do not come by: most services collect those on their own.
 */
export function reportError(error: unknown, componentStack?: string | null): void {
  console.error(createErrorReport(error, componentStack));
}

/**
 * Picks what helps to find the mistake. Give a service this report and not the error: the cause of an
 * ApiError is the answer of the server, and the full URL can hold a search or a token. Never add
 * request headers or form values either. The path can still contain the ID of a user.
 */
function createErrorReport(error: unknown, componentStack?: string | null) {
  const place = { path: window.location.pathname, componentStack: componentStack ?? undefined };

  if (!(error instanceof Error)) {
    return { name: typeof error, message: String(error), ...place };
  }

  const { name, message, stack } = error;
  if (!(error instanceof ApiError)) return { name, message, stack, ...place };

  const { kind, status, code } = error;

  // The message can be a text of the server that names a person, and the stack repeats it.
  return { name, kind, status, code, stack: stack?.replace(message, ''), ...place };
}
