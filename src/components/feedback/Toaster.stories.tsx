import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import preview from '@storybook-config/preview';

import { Toaster } from './Toaster';

const meta = preview.meta({
  component: Toaster,
  args: { theme: 'light' },
  render: (args) => (
    <div className="flex min-h-64 flex-wrap items-start gap-3">
      <Button variant="outline" onClick={() => toast.success('Ada Lovelace was added')}>
        Show a success
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.error('The role was not changed', { description: 'The server had a problem.' })
        }
      >
        Show an error
      </Button>
      <Toaster {...args} />
    </div>
  ),
});

/** For a short confirmation that needs no reaction. Anything else belongs into the page. */
export const Default = meta.story();

export const Dark = meta.story({ args: { theme: 'dark' }, globals: { theme: 'dark' } });
