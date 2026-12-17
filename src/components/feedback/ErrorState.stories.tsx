import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';

import { ErrorState } from './ErrorState';

const meta = preview.meta({
  component: ErrorState,
  args: {
    title: 'The users could not be loaded',
    description: 'The server had a problem. Try again in a few minutes.',
  },
});

export const WithRetry = meta.story({ args: { onRetry: fn() } });

export const Retrying = meta.story({ args: { onRetry: fn(), isRetrying: true } });

/** Leave out `onRetry` when another attempt cannot help. */
export const WithoutRetry = meta.story({
  args: {
    title: 'You have no access to this page',
    description: 'Ask an administrator for help.',
  },
});

export const Dark = meta.story({ args: { onRetry: fn() }, globals: { theme: 'dark' } });
