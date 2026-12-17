import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The same compilation as in vite.config.ts, so that the tests run the code that ships.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    include: ['tests/{unit,components,integration}/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    // Longer than asyncUtilTimeout in tests/setup.ts. A missing element is then named in the error.
    testTimeout: 40_000,
    // Fixed values, so that a local .env file cannot change the outcome of a test.
    env: {
      VITE_APP_NAME: 'Test app',
      VITE_API_BASE_URL: '/api',
      VITE_API_TIMEOUT_MS: '15000',
      VITE_ENABLE_API_MOCKING: 'false',
      VITE_PRODUCTION_URL: '',
      // Dates are compared as text, so every computer has to be in the same time zone.
      TZ: 'UTC',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.stories.tsx',
        // Starts the app in a real browser. The end-to-end tests cover it.
        'src/main.tsx',
        'src/mocks/enable-mocking.ts',
        'src/app/router/routeTree.gen.ts',
      ],
      reporter: ['text', 'html', 'lcov'],
      // No limit for branches: the React Compiler adds a branch for every value it caches, so that
      // number says little about the tests.
      thresholds: { lines: 85, functions: 85 },
    },
  },
});
