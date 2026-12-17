import { readdirSync } from 'node:fs';

import js from '@eslint/js';
import pluginQuery from '@tanstack/eslint-plugin-query';
import pluginRouter from '@tanstack/eslint-plugin-router';
import vitest from '@vitest/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import jestDom from 'eslint-plugin-jest-dom';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import playwright from 'eslint-plugin-playwright';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import storybook from 'eslint-plugin-storybook';
import testingLibrary from 'eslint-plugin-testing-library';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Dependency boundaries: a layer may only import from the layers below it.
 * The reasoning is in docs/ARCHITECTURE.md; `forbidden` lists the folders in src/ that are off limits.
 */
const layers = [
  {
    folders: ['lib', 'constants', 'types'],
    forbidden: ['app', 'features', 'components', 'hooks', 'stores', 'mocks'],
    reason: 'Infrastructure must not know about the user interface or about business features.',
  },
  {
    folders: ['stores', 'hooks'],
    forbidden: ['app', 'features', 'components', 'mocks'],
    reason: 'Stores and shared hooks must not depend on the interface that uses them.',
  },
  {
    folders: ['components'],
    forbidden: ['app', 'features', 'stores', 'mocks'],
    reason: 'Shared components stay reusable by receiving everything they need through props.',
  },
  {
    folders: ['features'],
    forbidden: ['app', 'mocks'],
    reason: 'A feature must work without knowing which route or layout renders it.',
  },
];

const layerZones = layers.map(({ folders, forbidden, reason }) => ({
  target: folders.map((folder) => `./src/${folder}`),
  from: forbidden.map((folder) => `./src/${folder}`),
  message: `${reason} See docs/ARCHITECTURE.md.`,
}));

/** The index.ts of a feature is its public API. Everything in its folders is internal. */
const PUBLIC_API_MESSAGE = "Import a feature through its public API: '@/features/<name>'.";

const featureZones = [
  { target: ['./src/app', './src/mocks'], from: './src/features/*/*/**' },
  ...readdirSync(`${import.meta.dirname}/src/features`).map((feature) => ({
    target: `./src/features/${feature}`,
    from: `./src/features/!(${feature})/*/**`,
  })),
].map((zone) => ({ ...zone, message: PUBLIC_API_MESSAGE }));

const STORAGE_MESSAGE =
  "Every script on the page can read this, so never keep a token here. For everything else, use '@/lib/utils/browserStorage'.";

export default defineConfig([
  globalIgnores([
    'dist',
    'storybook-static',
    'coverage',
    '.vitest',
    'playwright-report',
    'test-results',
    'src/app/router/routeTree.gen.ts',
  ]),

  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
  },

  // --- Every file -------------------------------------------------------------------------------
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({ noWarnOnMultipleProjects: true }),
      ],
    },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-console': ['error', { allow: ['warn', 'error'] }],

      // Injection: code must never be built from strings, and HTML never bypasses React's escaping.
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            'Render text or components. If you must render HTML, read docs/SECURITY.md first.',
        },
        {
          selector: "JSXAttribute[name.name='target'][value.value='_blank']",
          message: "Use <ExternalLink> from '@/components/shared/ExternalLink'.",
        },
      ],

      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      // Otherwise `import { type A }` still loads the module at runtime.
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/no-misused-promises': [
        'error',
        // React event handlers may be async.
        { checksVoidReturn: { attributes: false } },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [
            // This is how a route sends people elsewhere, or says that there is nothing to show.
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: ['Redirect', 'NotFoundError'],
            },
            // A check in the mock API ends a request by throwing the answer.
            { from: 'package', package: 'msw', name: 'HttpResponse' },
          ],
        },
      ],

      'import-x/no-cycle': 'error',
      'import-x/no-duplicates': ['error', { 'prefer-inline': true }],
      // TypeScript already verifies paths and names, and does it faster.
      'import-x/no-unresolved': 'off',
      'import-x/default': 'off',
      'import-x/named': 'off',
      'import-x/namespace': 'off',
      'import-x/no-named-as-default': 'off',
      'import-x/no-named-as-default-member': 'off',
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          pathGroups: [
            { pattern: '@/**', group: 'internal' },
            { pattern: '@tests/**', group: 'internal' },
            { pattern: '@storybook-config/**', group: 'internal' },
          ],
          pathGroupsExcludedImportTypes: ['builtin'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },

  // --- Application code -------------------------------------------------------------------------
  {
    files: ['src/**/*.{ts,tsx}', '.storybook/**/*.tsx'],
    extends: [
      reactHooks.configs.flat['recommended-latest'],
      // createLink of the router turns a component into a link, and returns a component.
      reactRefresh.configs.vite({ extraHOCs: ['createLink'] }),
      jsxA11y.configs.strict,
      pluginQuery.configs['flat/recommended-strict'],
      pluginRouter.configs['flat/react-recommended-type-checked'],
    ],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/**'],
    // Stories show a component together with whatever makes it interesting.
    ignores: ['**/*.stories.tsx'],
    rules: {
      // Looks at the file behind an import, so it does not matter how the path is written.
      'import-x/no-restricted-paths': [
        'error',
        { basePath: import.meta.dirname, zones: [...layerZones, ...featureZones] },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'cn',
              message: "The shadcn CLI adds this import. Use '@/lib/utils/cn' instead.",
            },
          ],
          patterns: [
            {
              regex: String.raw`^\.\./\.\./`,
              message: "Use the '@/' alias instead of climbing more than one folder.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**'],
    ignores: ['src/lib/utils/browserStorage.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'localStorage', message: STORAGE_MESSAGE },
        { name: 'sessionStorage', message: STORAGE_MESSAGE },
      ],
      'no-restricted-properties': [
        'error',
        { property: 'localStorage', message: STORAGE_MESSAGE },
        { property: 'sessionStorage', message: STORAGE_MESSAGE },
        { object: 'document', property: 'cookie', message: STORAGE_MESSAGE },
      ],
    },
  },
  {
    files: ['src/mocks/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`(^@|\.\.)/(app|components|features|hooks|stores)(/|$)`,
              allowTypeImports: true,
              message: 'Playwright runs the mock API in Node.js, where browser code fails to load.',
            },
          ],
        },
      ],
    },
  },
  {
    // Route files export a route object, and shadcn/ui files export their variants, next to components.
    files: ['src/app/router/routes/**', 'src/components/ui/**', '**/*.stories.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },

  // --- Stories ----------------------------------------------------------------------------------
  storybook.configs['flat/recommended'],

  // --- Tests ------------------------------------------------------------------------------------
  {
    files: ['tests/{unit,components,integration}/**/*.{ts,tsx}'],
    extends: [
      vitest.configs.recommended,
      testingLibrary.configs['flat/react'],
      jestDom.configs['flat/recommended'],
    ],
    settings: { vitest: { typecheck: true } },
  },
  {
    files: ['tests/e2e/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
    rules: {
      // Some behavior exists only on small or only on large screens.
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
    },
  },

  // --- Plain JavaScript (config files, scripts served as is) --------------------------------------
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['public/**/*.js'],
    languageOptions: { globals: globals.browser },
  },

  // Last: turn off every rule that Prettier already takes care of.
  prettier,
]);
