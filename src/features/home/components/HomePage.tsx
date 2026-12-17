import { Link, type LinkProps } from '@tanstack/react-router';

import { TextLink } from '@/components/shared/TextLink';
import { Button } from '@/components/ui/button';

import { ArchitectureDiagram } from './ArchitectureDiagram';

interface DemoScreen {
  name: string;
  to: LinkProps['to'];
  shows: string;
  code: string;
}

const DEMO_SCREENS: readonly DemoScreen[] = [
  {
    name: 'Dashboard',
    to: '/dashboard',
    shows: 'Figures that refresh themselves, a chart without a chart library, a list that grows',
    code: 'src/features/dashboard',
  },
  {
    name: 'Users',
    to: '/dashboard/users',
    shows: 'Search, filters and pages in the URL, and forms that show what the server rejects',
    code: 'src/features/users',
  },
  {
    name: 'Audit log',
    to: '/dashboard/audit-log',
    shows: 'Who signed in, who changed what, and what was refused. Only for super admins',
    code: 'src/features/audit-log',
  },
  {
    name: 'Settings',
    to: '/dashboard/settings',
    shows: 'Themes and preferences that are saved on this device',
    code: 'src/features/settings',
  },
  {
    name: 'Sign in',
    to: '/login',
    shows: 'Four roles, a way to reset a password, and the way back to where you wanted to go',
    code: 'src/features/auth',
  },
];

const FIRST_STEPS = [
  {
    title: 'Connect your API',
    text: 'Copy .env.example to .env.development.local, enter your URL and turn the mock API off.',
    guide: 'docs/API-INTEGRATION.md',
  },
  {
    title: 'Decide who may do what',
    text: 'A super admin and three more roles are there. Change their rights in src/lib/permissions.ts.',
    guide: 'docs/PERMISSIONS.md',
  },
  {
    title: 'Replace the demo',
    text: 'Add a folder to src/features and a route that renders it.',
    guide: 'docs/ADDING-FEATURES.md',
  },
  {
    title: 'Make it yours',
    text: 'Change the colors in src/styles/tokens.css. A test checks that they stay readable.',
    guide: 'docs/COMPONENT-GUIDELINES.md',
  },
];

export function HomePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div>
          <h1 className="text-display">
            The layers are in place.
            <br />
            Build on top.
          </h1>
          <p className="mt-5 max-w-prose text-body text-muted-foreground">
            A frontend to start any web project from. Sign-in, roles, data, forms, tables and tests
            are already connected. Look around the demo, then replace it with your own screens.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="px-5">
              <Link to="/dashboard">Open the dashboard</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="px-5">
              <Link to="/register">Create an account</Link>
            </Button>
          </div>
        </div>
        <ArchitectureDiagram />
      </section>

      <section className="border-t py-12">
        <h2 className="text-title">What the demo shows</h2>
        <ul className="mt-6 divide-y">
          {DEMO_SCREENS.map(({ name, to, shows, code }) => (
            <li
              key={name}
              className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[8rem_1fr_14rem] md:items-baseline"
            >
              <TextLink to={to} className="w-fit font-semibold">
                {name}
              </TextLink>
              <p>{shows}</p>
              <code className="font-sans text-sm text-muted-foreground">{code}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t py-12">
        <h2 className="text-title">Start your own project</h2>
        <ol className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {FIRST_STEPS.map(({ title, text, guide }, index) => (
            <li key={title} className="wrap-anywhere">
              <h3 className="text-heading">
                {index + 1}. {title}
              </h3>
              <p className="mt-1.5 text-muted-foreground">{text}</p>
              <p className="mt-1.5 text-sm">Guide: {guide}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
