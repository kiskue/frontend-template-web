import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, loadEnv, type IndexHtmlTransformHook, type Plugin } from 'vite';

import { securityHeaders } from './config/security-headers.ts';
import { APP_DESCRIPTION } from './src/app/config/app-description.ts';
import { parseEnv } from './src/lib/env.schema.ts';

/** Fills in what index.html says about the app. The name has its default in env.schema.ts. */
function describeApp(appName: string): Plugin {
  const escapeHtml = (text: string) => text.replace(/[&<"]/g, (sign) => `&#${sign.charCodeAt(0)};`);

  return {
    name: 'describe-app',
    transformIndexHtml: (html) =>
      html
        .replaceAll('%APP_NAME%', () => escapeHtml(appName))
        .replaceAll('%APP_DESCRIPTION%', () => escapeHtml(APP_DESCRIPTION)),
  };
}

/** Loads the font together with the code. Otherwise, the first texts would appear in another one. */
function preloadFont(): Plugin {
  const addLink: IndexHtmlTransformHook = (_html, { path, bundle = {} }) => {
    if (path !== '/index.html') return []; // Storybook has a page of its own.

    // Every page needs this file. Browsers load the others when a text has a letter from them.
    const file = Object.keys(bundle).find((name) => /-latin-wght-normal-.+\.woff2$/.test(name));
    if (!file) throw new Error('No font found. Correct or remove preloadFont() in vite.config.ts.');
    const attrs = { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true };

    return [{ tag: 'link', attrs: { ...attrs, href: `/${file}` }, injectTo: 'head' }];
  };

  return {
    name: 'preload-font',
    apply: 'build',
    transformIndexHtml: { order: 'post', handler: addLink },
  };
}

export default defineConfig(({ mode }) => {
  // Throws when a variable is wrong, so that a broken build never reaches a server.
  const { appName } = parseEnv(loadEnv(mode, process.cwd()));

  return {
    plugins: [
      // Must come before react(): it generates the route tree and splits each route into its own chunk.
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
        routesDirectory: './src/app/router/routes',
        generatedRouteTree: './src/app/router/routeTree.gen.ts',
      }),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      describeApp(appName),
      preloadFont(),
      // Emits the mock service worker only when the mock API is part of the build.
      msw(),
      // `pnpm analyze` writes an interactive bundle report.
      mode === 'analyze' && visualizer({ filename: 'dist/bundle-report.html', gzipSize: true }),
    ],
    resolve: {
      // Reads the aliases from tsconfig.base.json, so they are defined once.
      tsconfigPaths: true,
    },
    build: {
      // Most licences ask for their text next to the code. The one of the font is in public/.
      license: { fileName: 'licenses.md' },
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // Frameworks change less often than the app. In a file of their own, they stay in the
              // browser cache when a new version of the app is deployed.
              {
                name: 'framework',
                test: /node_modules[\\/](react|react-dom|scheduler|@tanstack[\\/](react-router|router-core|history|react-query|query-core))[\\/]/,
              },
            ],
          },
        },
      },
    },
    preview: {
      // Serve the production build with production headers, so that a CSP violation
      // shows up in `pnpm preview` and in the end-to-end tests instead of after a deployment.
      headers: securityHeaders,
      // No other website needs these files. Vite would also add "Vary: Origin", and Safari then loads
      // the font twice.
      cors: false,
    },
  };
});
