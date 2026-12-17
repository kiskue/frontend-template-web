import { StrataLayer } from '@/components/shared/StrataLayer';

const LAYERS = [
  { level: 1, name: 'app', contents: 'Routes, layouts and providers' },
  { level: 2, name: 'features', contents: 'Users, dashboard, settings and sign-in' },
  { level: 3, name: 'components, hooks, stores', contents: 'Building blocks for any feature' },
  { level: 4, name: 'lib', contents: 'API client, query client and utilities' },
] as const;

/** The folders of this project as layers of ground. The order is the real import rule. */
export function ArchitectureDiagram() {
  return (
    <figure>
      <ol className="overflow-hidden rounded-xl pt-4">
        {LAYERS.map(({ level, name, contents }) => (
          <li key={name}>
            <StrataLayer level={level} className="px-6 pt-5 pb-8 last:pb-6">
              <p className="text-heading">{name}</p>
              <p className="text-sm">{contents}</p>
            </StrataLayer>
          </li>
        ))}
      </ol>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        Code may only import from the layers below it. The linter rejects everything else.
      </figcaption>
    </figure>
  );
}
