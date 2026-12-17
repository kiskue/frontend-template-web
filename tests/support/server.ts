import { setupServer } from 'msw/node';

/** Answers the requests of a test. It has no handlers of its own: every test adds what it needs. */
export const server = setupServer();
