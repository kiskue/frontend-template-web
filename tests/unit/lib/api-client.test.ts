import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createApiClient, noContent } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { ApiClientConfig } from '@/lib/api/types';
import { server } from '@tests/support/server';

const API_URL = 'https://api.example.com/v1';
const itemSchema = z.object({ id: z.number() });

function createTestClient(config: Partial<ApiClientConfig> = {}) {
  return createApiClient({ baseUrl: API_URL, timeoutMs: 1000, ...config });
}

/** Answers with what the client sent, so that a test can look at the request. */
function captureRequest(method: 'get' | 'post') {
  const requests: Request[] = [];
  server.use(
    http[method](`${API_URL}/items`, ({ request }) => {
      requests.push(request.clone());

      return new HttpResponse(null, { status: 204 });
    }),
  );

  return requests;
}

async function catchApiError(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof ApiError))
    throw new Error('Expected the request to fail with an ApiError');

  return error;
}

describe('a successful request', () => {
  it('returns the body that the schema describes', async () => {
    server.use(http.get(`${API_URL}/items/7`, () => HttpResponse.json({ id: 7, secret: 'x' })));

    const item = await createTestClient().get('/items/7', { schema: itemSchema });

    expect(item).toEqual({ id: 7 });
  });

  it('leaves empty parameters out of the URL and repeats the key for lists', async () => {
    const requests = captureRequest('get');

    await createTestClient().get('/items', {
      params: { page: 2, search: '', role: undefined, owner: null, tag: ['new', 'sale & more'] },
      schema: noContent,
    });

    expect(requests[0]?.url).toBe(`${API_URL}/items?page=2&tag=new&tag=sale+%26+more`);
  });

  it('sends an object as JSON', async () => {
    const requests = captureRequest('post');

    await createTestClient().post('/items', { body: { name: 'Lamp' }, schema: noContent });

    expect(requests[0]?.headers.get('Content-Type')).toBe('application/json');
    expect(await requests[0]?.json()).toEqual({ name: 'Lamp' });
  });

  it('leaves no copy of the answer on the device', async () => {
    captureRequest('get');
    // The mock server sees only what travels over the network, and this setting does not.
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await createTestClient().get('/items', { schema: noContent });

    expect(fetchSpy.mock.calls[0]?.[1]).toMatchObject({ cache: 'no-store' });
  });

  it('lets the browser set the content type of a form with files', async () => {
    const requests = captureRequest('post');
    const body = new FormData();
    body.append('name', 'Lamp');

    await createTestClient().post('/items', { body, schema: noContent });

    expect(requests[0]?.headers.get('Content-Type')).toMatch(/^multipart\/form-data; boundary=/);
  });

  it('adds the headers of the authentication hook', async () => {
    const requests = captureRequest('get');
    const client = createTestClient({
      getHeaders: () => Promise.resolve({ 'X-CSRF-Token': 'abc' }),
    });

    await client.get('/items', { schema: noContent });

    expect(requests[0]?.headers.get('X-CSRF-Token')).toBe('abc');
  });

  it('returns a file as a blob', async () => {
    server.use(
      http.get(
        `${API_URL}/report`,
        () => new HttpResponse('%PDF', { headers: { 'Content-Type': 'application/pdf' } }),
      ),
    );

    const file = await createTestClient().get('/report', { schema: z.instanceof(Blob) });

    expect(await file.text()).toBe('%PDF');
  });
});

describe('a request that the server rejects', () => {
  it('passes on the message, the code and the field errors', async () => {
    server.use(
      http.post(`${API_URL}/items`, () =>
        HttpResponse.json(
          { detail: 'Some values are wrong.', code: 'invalid', errors: { name: ['Too long'] } },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    const error = await catchApiError(createTestClient().post('/items', { schema: noContent }));

    expect(error).toMatchObject({
      kind: 'http',
      status: 422,
      code: 'invalid',
      message: 'Some values are wrong.',
      fieldErrors: { name: ['Too long'] },
    });
  });

  it('hides the details of a server failure', async () => {
    server.use(
      http.get(`${API_URL}/items`, () =>
        HttpResponse.json({ detail: 'NullPointerException at db.internal:5432' }, { status: 500 }),
      ),
    );

    const error = await catchApiError(createTestClient().get('/items', { schema: noContent }));

    expect(error.message).toBe('The server had a problem. Try again in a few minutes.');
  });

  it('keeps the status when the explanation is broken', async () => {
    server.use(
      http.get(
        `${API_URL}/items`,
        () =>
          new HttpResponse('{"detail": ', {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }),
      ),
    );

    const error = await catchApiError(createTestClient().get('/items', { schema: noContent }));

    expect(error).toMatchObject({ kind: 'http', status: 401 });
  });

  it('keeps the status when the connection breaks during the explanation', async () => {
    const brokenBody = new ReadableStream({
      pull: (controller) => controller.error(new TypeError('terminated')),
    });
    // The mock server can only lose a connection before it answers.
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(brokenBody, { status: 401 }));

    const error = await catchApiError(createTestClient().get('/items', { schema: noContent }));

    expect(error).toMatchObject({ kind: 'http', status: 401 });
  });

  it('can be cancelled while the explanation arrives', async () => {
    const controller = new AbortController();
    // The answer begins, but its body never comes.
    const endlessBody = new ReadableStream({ pull: () => controller.abort() });
    server.use(http.get(`${API_URL}/items`, () => new HttpResponse(endlessBody, { status: 409 })));

    const request = createTestClient().get('/items', {
      schema: noContent,
      signal: controller.signal,
    });

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });

  it.each([
    ['an empty code', { code: null }],
    // The example in RFC 9457 looks like this.
    ['a list of errors', { errors: [{ detail: 'must be positive', pointer: '#/age' }] }],
    ['errors as plain text', { errors: { name: 'Too long' } }],
  ])('shows the explanation next to %s', async (_case, unusualPart) => {
    server.use(
      http.get(`${API_URL}/items`, () =>
        HttpResponse.json({ detail: 'The order is closed.', ...unusualPart }, { status: 409 }),
      ),
    );

    const error = await catchApiError(createTestClient().get('/items', { schema: noContent }));

    expect(error.message).toBe('The order is closed.');
  });

  it('understands an error page instead of JSON', async () => {
    server.use(
      http.get(`${API_URL}/items`, () =>
        HttpResponse.html('<h1>Bad gateway</h1>', { status: 404 }),
      ),
    );

    const error = await catchApiError(createTestClient().get('/items', { schema: noContent }));

    expect(error).toMatchObject({
      status: 404,
      message: 'This item does not exist or was deleted.',
    });
  });
});

describe('a request without a usable answer', () => {
  // The page cannot say which field is wrong, so the console does it during development.
  it('names the request and the field when a body does not match the schema', async () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(http.get(`${API_URL}/items/7`, () => HttpResponse.json({ id: 'seven' })));

    const error = await catchApiError(createTestClient().get('/items/7', { schema: itemSchema }));

    expect(error.kind).toBe('invalid-response');
    expect(logError).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('GET /items/7'),
      expect.objectContaining({ issues: [expect.objectContaining({ path: ['id'] })] }),
    );
  });

  it('reports broken JSON', async () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.get(
        `${API_URL}/items/7`,
        () => new HttpResponse('{"id": ', { headers: { 'Content-Type': 'application/json' } }),
      ),
    );

    const error = await catchApiError(createTestClient().get('/items/7', { schema: itemSchema }));

    expect(error.kind).toBe('invalid-response');
    expect(logError).toHaveBeenCalledOnce();
  });

  it('reports a lost connection', async () => {
    server.use(http.get(`${API_URL}/items`, () => HttpResponse.error()));

    const error = await catchApiError(createTestClient().get('/items', { schema: noContent }));

    expect(error.kind).toBe('network');
  });

  it('gives up when the time limit is over', async () => {
    server.use(http.get(`${API_URL}/items`, () => new Promise<never>(() => undefined)));

    const error = await catchApiError(
      createTestClient().get('/items', { schema: noContent, timeoutMs: 20 }),
    );

    expect(error.kind).toBe('timeout');
  });

  it('passes on a cancellation unchanged, because it is not a failure', async () => {
    const controller = new AbortController();
    const onRequest = vi.fn();
    server.use(
      http.get(`${API_URL}/items`, () => {
        onRequest();

        return new Promise<never>(() => undefined);
      }),
    );

    const request = createTestClient().get('/items', {
      schema: noContent,
      signal: controller.signal,
    });
    await vi.waitFor(() => expect(onRequest).toHaveBeenCalledOnce());
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });
});
