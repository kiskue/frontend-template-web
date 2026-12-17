import { SearchXIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import preview from '@storybook-config/preview';

import { EmptyState } from './EmptyState';

const meta = preview.meta({
  component: EmptyState,
  args: {
    title: 'No users yet',
    description: 'Use “Add user” to invite the first person.',
  },
});

export const Default = meta.story();

export const WithAction = meta.story({
  args: {
    icon: SearchXIcon,
    title: 'No users match your filters',
    description: 'Try another name or email address, or remove a filter.',
    action: <Button variant="outline">Clear filters</Button>,
  },
});

export const Dark = meta.story({ ...WithAction.input, globals: { theme: 'dark' } });
