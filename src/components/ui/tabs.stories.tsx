import preview from '@storybook-config/preview';

import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';

const meta = preview.meta({
  component: Tabs,
  args: { defaultValue: 'details' },
  render: (args) => (
    <Tabs {...args}>
      <TabsList>
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
        <TabsTrigger value="billing" disabled>
          Billing
        </TabsTrigger>
      </TabsList>
      <TabsContent value="details">The arrow keys move between the tabs.</TabsContent>
      <TabsContent value="history">Nothing has changed so far.</TabsContent>
    </Tabs>
  ),
});

/** For parts of one page. Parts that deserve an address of their own belong on separate pages. */
export const Default = meta.story();

export const Dark = meta.story({ globals: { theme: 'dark' } });
