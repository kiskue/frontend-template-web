import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';
import { createAppRuntime } from './app/createAppRuntime';
import { loadPageCode } from './app/router/loadPageCode';
import { reportError } from './lib/report-error';
import { followOtherTabs } from './stores/all-stores';
import './styles/globals.css';

async function startApp() {
  // Vite fills in this condition at build time, so a build for a real API contains no mock code.
  if (import.meta.env.VITE_ENABLE_API_MOCKING === 'true') {
    try {
      const { enableMocking } = await import('./mocks/enable-mocking');
      await enableMocking();
    } catch (error) {
      // Without a server the app can still say what is wrong. An empty page cannot.
      reportError(error);
    }
  }

  followOtherTabs();

  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('index.html has no element with the id "root"');

  const runtime = createAppRuntime();
  loadPageCode(runtime.router);
  // index.html has a title and a description for programs that run no JavaScript. Once the first
  // page is on the screen, it brings its own.
  const stopWaiting = runtime.router.subscribe('onRendered', () => {
    stopWaiting();
    for (const tag of document.querySelectorAll('[data-until-rendered]')) tag.remove();
  });

  createRoot(rootElement, {
    onUncaughtError: (error, { componentStack }) => reportError(error, componentStack),
  }).render(
    <StrictMode>
      <App runtime={runtime} />
    </StrictMode>,
  );
}

void startApp();
