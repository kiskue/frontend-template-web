import preview from '@storybook-config/preview';

import { Button } from './button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';

const meta = preview.meta({
  component: DropdownMenu,
  args: { defaultOpen: true },
  parameters: {
    layout: 'centered',
    // The button behind the open menu is hidden, but it can take the focus. axe warns about that. It
    // cannot know that the menu keeps the focus inside.
    a11y: { config: { rules: [{ id: 'aria-hidden-focus', enabled: false }] } },
  },
  render: (args) => (
    <div className="h-48">
      <DropdownMenu {...args}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Actions</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Edit</DropdownMenuItem>
          <DropdownMenuItem>Duplicate</DropdownMenuItem>
          <DropdownMenuItem disabled>Archive</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  ),
});

/** For actions. To choose a value, use a Select. */
export const Open = meta.story();

export const Dark = meta.story({ globals: { theme: 'dark' } });
