import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';

import { DataTableFilter } from './DataTableFilter';

const meta = preview.meta({
  component: DataTableFilter,
  args: {
    label: 'Filter by category',
    allLabel: 'All categories',
    options: [
      { value: 'furniture', label: 'Furniture' },
      { value: 'lighting', label: 'Lighting' },
    ],
    value: undefined,
    onValueChange: fn(),
  },
});

/** The page owns the value, usually in its address. See the Actions panel for what it receives. */
export const Default = meta.story();

export const Filtered = meta.story({ args: { value: 'lighting' } });
