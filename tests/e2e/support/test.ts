import { defineNetworkFixture, type NetworkFixture } from '@msw/playwright';
import { test as base, expect } from '@playwright/test';

import { parseEnv } from '@/lib/env.schema';
import type { UserRole } from '@/lib/permissions';
import { createMockDatabase, type MockDatabase } from '@/mocks/database';
import { createHandlers } from '@/mocks/handlers';
import { signInAs } from '@tests/support/signInAs';

const VIOLATION = 'Violation of the security policy:';

/** The settings of the tested build. playwright.config.ts passes the same values to the build. */
export const { apiBaseUrl, appName } = parseEnv(process.env);

interface Options {
  /** Set this to false with `test.use()` to start as a visitor. */
  isSignedIn: boolean;
  /** The role of the person who is signed in. */
  role: UserRole;
}

interface Fixtures {
  /** The data behind the mock API. Every test has its own. */
  database: MockDatabase;
  /** Answers the requests of the app. Use `network.use()` to change an answer in one test. */
  network: NetworkFixture;
  /** Fails a test when one of its tabs reports a crash or a violation of the security policy. */
  browserProblems: string[];
}

export const test = base.extend<Options & Fixtures>({
  isSignedIn: [true, { option: true }],
  role: ['super_admin', { option: true }],

  database: async ({ isSignedIn, role }, use) => {
    const database = createMockDatabase();
    if (isSignedIn) signInAs(database, role);

    await use(database);
  },

  network: [
    async ({ context, database }, use) => {
      const network = defineNetworkFixture({
        context,
        handlers: createHandlers({ baseUrl: apiBaseUrl, database }),
      });
      await network.enable();
      await use(network);
      await network.disable();
    },
    { auto: true },
  ],

  browserProblems: [
    async ({ context }, use) => {
      const problems: string[] = [];
      context.on('weberror', (webError) => problems.push(webError.error().message));
      context.on('console', (message) => {
        if (message.text().startsWith(VIOLATION)) problems.push(message.text());
      });
      // Every browser words its own message differently, but all of them send this event.
      await context.addInitScript((prefix) => {
        document.addEventListener('securitypolicyviolation', ({ effectiveDirective, blockedURI }) =>
          console.error(prefix, effectiveDirective, blockedURI),
        );
      }, VIOLATION);

      await use(problems);

      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
