import preview from '@storybook-config/preview';

import { Input } from './input';
import { Label } from './label';

const meta = preview.meta({
  component: Input,
  args: { id: 'email', type: 'email', placeholder: 'name@example.com' },
  render: (args) => (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor={args.id}>Email address</Label>
      <Input {...args} />
    </div>
  ),
});

/** The plain control. Forms use TextField, which adds the label, the hint and the error message. */
export const Default = meta.story();

export const Filled = meta.story({ args: { defaultValue: 'ada@example.com' } });

export const Invalid = meta.story({
  args: { defaultValue: 'ada@', 'aria-invalid': true },
});

export const Disabled = meta.story({
  args: { defaultValue: 'ada@example.com', disabled: true },
});

export const Dark = meta.story({ globals: { theme: 'dark' } });
