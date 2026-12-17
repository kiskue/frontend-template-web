import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';

import { ConfirmDialog } from './ConfirmDialog';

const meta = preview.meta({
  component: ConfirmDialog,
  args: {
    isOpen: true,
    onOpenChange: fn(),
    onConfirm: fn(),
    title: 'Delete Priya Nair?',
    description: 'This person loses access right away. You cannot undo this.',
    confirmLabel: 'Delete user',
    pendingLabel: 'Deleting',
    isDestructive: true,
  },
});

export const Destructive = meta.story();

export const Harmless = meta.story({
  args: {
    title: 'Restore the default settings?',
    description: 'The theme, the sidebar, tables and dates go back to how they were at first.',
    confirmLabel: 'Restore defaults',
    pendingLabel: 'Restoring',
    isDestructive: false,
  },
});

/** While the action runs, the dialog cannot be closed. */
export const Pending = meta.story({ args: { isPending: true } });

/** The dialog stays open after a failure, so that the person can try again. */
export const Failed = meta.story({
  args: { errorMessage: 'The server cannot be reached. Check your connection and try again.' },
});

export const Phone = meta.story({ globals: { viewport: { value: 'mobile1' } } });

export const Dark = meta.story({ globals: { theme: 'dark' } });
