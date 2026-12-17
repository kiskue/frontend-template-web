import { http } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { network } from 'virtual:msw';

import { env } from '@/lib/env';
import { browserStorage } from '@/lib/utils/browserStorage';

import { createMockDatabase } from './database';
import { createHandlers } from './handlers';

/** Answers API requests in the browser. Changes are kept in localStorage, so a reload keeps them. */
export async function enableMocking(): Promise<void> {
  const database = createMockDatabase(browserStorage);

  network.configure({
    handlers: [
      // Waits as long as a real server would, then passes the request on to the next handler.
      http.all(`${env.apiBaseUrl}/*`, async () => {
        await delay();
      }),
      ...createHandlers({ baseUrl: env.apiBaseUrl, database }),
    ],
    onUnhandledFrame: 'bypass',
  });
  await network.enable();
}
