import preview from '@storybook-config/preview';

import { Alert } from './Alert';

const meta = preview.meta({
  component: Alert,
  args: {
    variant: 'info',
    title: 'This is a demo',
    children: 'Changes stay in this browser.',
  },
});

export const Default = meta.story();

export const Variants = meta.story({
  render: () => (
    <div className="flex max-w-xl flex-col gap-3">
      <Alert variant="info">Your session has ended. Sign in to continue.</Alert>
      <Alert variant="success">Your email address is confirmed.</Alert>
      <Alert variant="warning">Access ends in three days.</Alert>
      <Alert variant="destructive" title="The user was not saved">
        Another user already has this email address.
      </Alert>
    </div>
  ),
});

export const Dark = meta.story({ ...Variants.input, globals: { theme: 'dark' } });
