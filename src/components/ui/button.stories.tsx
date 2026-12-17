import { PlusIcon, RefreshCwIcon, Trash2Icon } from 'lucide-react';
import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';

import { Button } from './button';
import { Spinner } from './spinner';

const meta = preview.meta({
  component: Button,
  args: { children: 'Save changes', onClick: fn() },
});

/** The main action. Use one per area. */
export const Primary = meta.story();

/** From the strongest to the weakest. A destructive button removes something for good. */
export const Variants = meta.story({
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Save changes</Button>
      <Button variant="secondary">Duplicate</Button>
      <Button variant="outline">Cancel</Button>
      <Button variant="ghost">Clear filters</Button>
      <Button variant="link">Learn more</Button>
      <Button variant="destructive">Delete user</Button>
    </div>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="xs">Extra small</Button>
      <Button size="sm">Small</Button>
      <Button>Default</Button>
      <Button size="lg">Large</Button>
    </div>
  ),
});

/** A button without text needs an `aria-label`. */
export const WithIcon = meta.story({
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <PlusIcon aria-hidden="true" />
        Add user
      </Button>
      <Button variant="outline" size="icon" aria-label="Refresh">
        <RefreshCwIcon />
      </Button>
      <Button variant="destructive" size="icon" aria-label="Delete">
        <Trash2Icon />
      </Button>
    </div>
  ),
});

/** Forms use SubmitButton, which does this by itself. */
export const Loading = meta.story({
  args: {
    disabled: true,
    children: (
      <>
        <Spinner />
        Saving changes
      </>
    ),
  },
});

export const Disabled = meta.story({ args: { disabled: true } });

export const Dark = meta.story({ ...Variants.input, globals: { theme: 'dark' } });
