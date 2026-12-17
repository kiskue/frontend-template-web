import type { MockDatabase } from './database';

export interface HandlerOptions {
  /** The same value as VITE_API_BASE_URL. */
  baseUrl: string;
  database: MockDatabase;
}
