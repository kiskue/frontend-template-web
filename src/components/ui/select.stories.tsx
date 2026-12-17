import preview from '@storybook-config/preview';

import { Label } from './label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

const meta = preview.meta({
  component: Select,
  args: { defaultValue: 'editor' },
  render: (args) => (
    <div className="grid w-64 gap-2">
      <Label htmlFor="role">Role</Label>
      <Select {...args}>
        <SelectTrigger id="role" className="w-full">
          <SelectValue placeholder="Choose a role" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="admin">Admin</SelectItem>
          <SelectItem value="editor">Editor</SelectItem>
          <SelectItem value="viewer">Viewer</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
});

export const Default = meta.story();

export const Empty = meta.story({ args: { defaultValue: undefined } });

export const Disabled = meta.story({ args: { disabled: true } });
