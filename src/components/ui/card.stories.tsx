import preview from '@storybook-config/preview';

import { Button } from './button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './card';
import { Skeleton } from './skeleton';

const meta = preview.meta({
  component: Card,
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
});

export const Default = meta.story({
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>Access</CardTitle>
        <CardDescription>What this person is allowed to do.</CardDescription>
      </CardHeader>
      <CardContent>Editors can change content, but not other users.</CardContent>
    </Card>
  ),
});

export const WithActions = meta.story({
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>New users per week</CardTitle>
        <CardAction>
          <Button variant="ghost" size="sm">
            Show table
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>18 people joined in the past four weeks.</CardContent>
      <CardFooter>
        <Button variant="outline" size="sm">
          See all users
        </Button>
      </CardFooter>
    </Card>
  ),
});

/** Placeholders keep the size of the content, so nothing jumps when it arrives. */
export const Loading = meta.story({
  render: () => (
    <Card>
      <CardHeader>
        <CardTitle>New users per week</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </CardContent>
    </Card>
  ),
});

export const Dark = meta.story({ ...Default.input, globals: { theme: 'dark' } });
