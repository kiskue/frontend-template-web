import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';
import { reportError } from '@/lib/report-error';

function getReport(error: unknown, componentStack?: string) {
  const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  reportError(error, componentStack);

  return logError.mock.lastCall?.[0] as unknown;
}

describe('reportError', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('tells what broke and where', () => {
    window.history.replaceState(null, '', '/dashboard/users');
    const error = new TypeError('Broken');

    expect(getReport(error, 'at UsersPage')).toEqual({
      name: 'TypeError',
      message: 'Broken',
      path: '/dashboard/users',
      stack: error.stack,
      componentStack: 'at UsersPage',
    });
  });

  it('tells which kind of request failed', () => {
    const error = new ApiError({ kind: 'http', message: 'Broken', status: 409, code: 'closed' });

    expect(getReport(error)).toMatchObject({
      name: 'ApiError',
      kind: 'http',
      status: 409,
      code: 'closed',
      stack: expect.stringContaining('report-error.test.ts') as string,
    });
  });

  it('leaves out what can hold personal data: the answer of the server and the rest of the URL', () => {
    window.history.replaceState(null, '', '/reset-password?search=camille#camille-token');
    const error = new ApiError({
      kind: 'http',
      message: 'There is already an account for camille@example.com',
      fieldErrors: { email: ['camille@example.com is taken'] },
      cause: { email: 'camille@example.com' },
    });

    expect(JSON.stringify(getReport(error))).not.toContain('camille');
  });

  it('accepts whatever a program can throw', () => {
    expect(getReport('Out of paper')).toMatchObject({ name: 'string', message: 'Out of paper' });
    expect(getReport(undefined)).toMatchObject({ name: 'undefined', message: 'undefined' });
  });
});
