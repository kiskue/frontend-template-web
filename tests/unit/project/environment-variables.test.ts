import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

function findNames(file: string, pattern: RegExp): string[] {
  return [...readFileSync(file, 'utf8').matchAll(pattern)].map(([, name = '']) => name).sort();
}

// GitHub passes on only what the workflow names. Nobody would notice that a setting has no effect.
it('the production build gets every setting from .env.example', () => {
  const settings = findNames('.env.example', /^(VITE_\w+)=/gm);
  const passedSettings = findNames(
    '.github/workflows/ci.yml',
    /^ {2}(VITE_\w+): \$\{\{ vars\.\1 \}\}$/gm,
  );

  // Except for this one, on purpose: the app that people use never contains the mock API.
  expect(passedSettings).toEqual(settings.filter((name) => name !== 'VITE_ENABLE_API_MOCKING'));
});

// The pipeline has settings of its own, and so has everyone with a local .env file.
it.each(['vitest.config.ts', 'playwright.config.ts'])(
  'no setting from outside can change a test, because %s has a value for each',
  (file) => {
    const settings = findNames('.env.example', /^(VITE_\w+)=/gm);

    expect(findNames(file, /^ +(VITE_\w+): /gm)).toEqual(settings);
  },
);
