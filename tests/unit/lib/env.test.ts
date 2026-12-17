import { describe, expect, it } from 'vitest';

import { parseEnv } from '@/lib/env.schema';

describe('parseEnv', () => {
  it('has a default for everything', () => {
    expect(parseEnv({})).toEqual({
      appName: expect.any(String) as string,
      apiBaseUrl: '/api',
      apiTimeoutMs: 15_000,
      isApiMockingEnabled: false,
      productionOrigin: null,
    });
  });

  it('converts the text of environment variables', () => {
    const env = parseEnv({ VITE_API_TIMEOUT_MS: '5000', VITE_ENABLE_API_MOCKING: 'true' });

    expect(env).toMatchObject({ apiTimeoutMs: 5000, isApiMockingEnabled: true });
  });

  it('treats an empty variable as a missing one', () => {
    expect(parseEnv({ VITE_API_BASE_URL: '' }).apiBaseUrl).toBe('/api');
  });

  it.each([
    '/api',
    '/',
    'https://api.example.com/v1',
    'http://localhost:8080',
    'http://127.0.0.1/v1',
  ])('accepts %s as the address of the API', (address) => {
    expect(parseEnv({ VITE_API_BASE_URL: address }).apiBaseUrl).toBe(address);
  });

  it.each([
    ['without encryption', 'http://api.example.com'],
    ['on another server that only looks like this one', 'http://localhost.example.com'],
    ['on another server without a protocol', '//api.example.com'],
  ])('refuses an API %s', (_reason, address) => {
    expect(() => parseEnv({ VITE_API_BASE_URL: address })).toThrow(/VITE_API_BASE_URL/);
  });

  it('keeps the part of the production address that every page has in common', () => {
    const env = parseEnv({ VITE_PRODUCTION_URL: 'https://app.example.com/login' });

    expect(env.productionOrigin).toBe('https://app.example.com');
    expect(() => parseEnv({ VITE_PRODUCTION_URL: 'app.example.com' })).toThrow(
      /VITE_PRODUCTION_URL/,
    );
  });

  it('lists every problem at once', () => {
    const variables = { VITE_API_BASE_URL: 'api.example.com', VITE_ENABLE_API_MOCKING: 'yes' };

    expect(() => parseEnv(variables)).toThrow(
      /VITE_API_BASE_URL[\s\S]*VITE_ENABLE_API_MOCKING|VITE_ENABLE_API_MOCKING[\s\S]*VITE_API_BASE_URL/,
    );
  });
});
