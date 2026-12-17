import preview from '@storybook-config/preview';

import { Button } from './button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';
import { Input } from './input';
import { Label } from './label';

const meta = preview.meta({
  component: Dialog,
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger asChild>
        <Button>Rename project</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename the project</DialogTitle>
          <DialogDescription>Links to the project keep working.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" defaultValue="Spring campaign" />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button>Rename</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
});

/** Escape closes the dialog, and the focus returns to the button that opened it. */
export const Default = meta.story();

export const Open = meta.story({ args: { defaultOpen: true } });

export const OpenOnAPhone = meta.story({
  args: { defaultOpen: true },
  globals: { viewport: { value: 'mobile1' } },
});

export const OpenInTheDark = meta.story({
  args: { defaultOpen: true },
  globals: { theme: 'dark' },
});
