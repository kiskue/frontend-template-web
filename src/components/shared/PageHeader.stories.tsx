import { Button } from '@/components/ui/button';
import preview from '@storybook-config/preview';

import { PageHeader } from './PageHeader';

const meta = preview.meta({
  component: PageHeader,
  args: {
    title: 'Users',
    description: 'Everyone who can sign in, and what they are allowed to do.',
  },
});

export const Default = meta.story();

export const WithActions = meta.story({
  args: {
    actions: (
      <>
        <Button variant="outline">Export</Button>
        <Button>Add user</Button>
      </>
    ),
  },
});

export const LongTitleOnAPhone = meta.story({
  args: {
    ...WithActions.input.args,
    title: 'Maximiliana Wolfeschlegelsteinhausenbergerdorff',
    description: 'maximiliana.wolfeschlegelsteinhausenbergerdorff@example.com',
  },
  globals: { viewport: { value: 'mobile1' } },
});
