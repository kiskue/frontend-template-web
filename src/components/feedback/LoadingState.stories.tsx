import preview from '@storybook-config/preview';

import { LoadingState } from './LoadingState';

const meta = preview.meta({
  component: LoadingState,
  args: { label: 'Loading user' },
});

export const Default = meta.story();

export const Dark = meta.story({ globals: { theme: 'dark' } });
