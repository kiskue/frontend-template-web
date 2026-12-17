import { format } from 'node:util';

import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';

import { resetStores } from '@/stores/all-stores';

import { matchMedia, resetMediaQueries } from './support/media-queries';
import { server } from './support/server';

// Continuous integration is slower than a laptop. Waiting longer costs nothing when a test passes.
configure({ asyncUtilTimeout: 10_000 });

// --- Browser features that jsdom does not have ---------------------------------------------------
class ResizeObserverStub {
  observe = () => undefined;
  unobserve = () => undefined;
  disconnect = () => undefined;
}

window.matchMedia = matchMedia;
window.ResizeObserver = ResizeObserverStub;
window.scrollTo = () => undefined;
HTMLCanvasElement.prototype.getContext = () => null;
Element.prototype.scrollIntoView = () => undefined;
Element.prototype.hasPointerCapture = () => false;
Element.prototype.setPointerCapture = () => undefined;
Element.prototype.releasePointerCapture = () => undefined;

// --- A quiet console ------------------------------------------------------------------------------
// React, Radix UI and the router report mistakes there and nowhere else, so a message fails the test.
// A test that causes one on purpose turns it off first, as in tests/integration/routing.test.tsx.
const consoleMessages: string[] = [];

beforeEach(() => {
  for (const method of ['error', 'warn'] as const) {
    vi.spyOn(console, method).mockImplementation((...message: unknown[]) => {
      consoleMessages.push(format(...message));
    });
  }
});

// --- The mock server, and a clean start for every test --------------------------------------------
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetStores();
  resetMediaQueries();
  localStorage.clear();
  document.documentElement.className = '';
  // Last, because the cleanup can cause a message as well.
  expect(consoleMessages.splice(0)).toEqual([]);
});

afterAll(() => server.close());
