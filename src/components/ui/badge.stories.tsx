import preview from '@storybook-config/preview';

import { Badge } from './badge';

const meta = preview.meta({ component: Badge, args: { children: 'Active' } });

export const Default = meta.story();

/** The text carries the meaning. The color only supports it. */
export const Variants = meta.story({
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Badge variant="success">Active</Badge>
      <Badge variant="info">Invited</Badge>
      <Badge variant="warning">Expires soon</Badge>
      <Badge variant="destructive">Suspended</Badge>
      <Badge variant="secondary">Draft</Badge>
      <Badge variant="outline">Archived</Badge>
      <Badge>New</Badge>
    </div>
  ),
});

export const Dark = meta.story({ ...Variants.input, globals: { theme: 'dark' } });
