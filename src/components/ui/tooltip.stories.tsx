import { PencilIcon } from 'lucide-react';

import preview from '@storybook-config/preview';

import { Button } from './button';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const meta = preview.meta({
  component: Tooltip,
  args: { defaultOpen: true },
  parameters: { layout: 'centered' },
  render: (args) => (
    <Tooltip {...args}>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Edit">
          <PencilIcon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Edit</TooltipContent>
    </Tooltip>
  ),
});

/** Names a button that only has an icon. Touch screens never show it, so it must not say more. */
export const Open = meta.story();

export const Dark = meta.story({ globals: { theme: 'dark' } });
