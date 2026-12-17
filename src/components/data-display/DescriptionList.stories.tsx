import { Badge } from '@/components/ui/badge';
import preview from '@storybook-config/preview';

import { DescriptionItem, DescriptionList } from './DescriptionList';

const meta = preview.meta({
  component: DescriptionList,
  args: {
    children: (
      <>
        <DescriptionItem label="Order">2026-0417</DescriptionItem>
        <DescriptionItem label="Status">
          <Badge variant="success">Delivered</Badge>
        </DescriptionItem>
        <DescriptionItem label="Address">{'Harbor Street 4\n20457 Hamburg'}</DescriptionItem>
      </>
    ),
  },
});

export const Default = meta.story();

/** On a narrow screen, each value moves below its label. */
export const Phone = meta.story({ globals: { viewport: { value: 'mobile1' } } });
