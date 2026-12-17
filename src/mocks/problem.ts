import { HttpResponse } from 'msw/http';

interface Problem {
  detail: string;
  code?: string;
  /** Messages for single fields, by field name. */
  errors?: Record<string, string[]>;
}

/** An error answer in the standard format (RFC 9457). */
export function problem(status: number, body: Problem) {
  return HttpResponse.json(
    { status, ...body },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

export function unauthorized() {
  return problem(401, { code: 'unauthorized', detail: 'Your session has ended. Sign in again.' });
}

export function forbidden() {
  return problem(403, { code: 'forbidden', detail: 'You do not have permission to do this.' });
}
