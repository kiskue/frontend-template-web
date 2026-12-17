import { useId, type ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

type StrataLevel = 1 | 2 | 3 | 4;

interface StrataStyle {
  surface: string;
  edge: string;
  edgePath: string;
  /** The hatching that geological maps use for this kind of ground. */
  texture: { width: number; height: number; path: string };
}

const STYLE_BY_LEVEL: Record<StrataLevel, StrataStyle> = {
  // Topsoil: dots
  1: {
    surface: 'bg-strata-1 text-strata-1-foreground',
    edge: 'fill-strata-1',
    edgePath: 'M0 16V9C44 3 88 12 142 8S236 1 291 6S362 12 400 7V16Z',
    texture: { width: 22, height: 16, path: 'M3 4h.01M14 8h.01M8 13h.01M20 2h.01' },
  },
  // Shale: broken lines
  2: {
    surface: 'bg-strata-2 text-strata-2-foreground',
    edge: 'fill-strata-2',
    edgePath: 'M0 16V5C52 11 96 2 151 7S246 14 302 8S368 3 400 9V16Z',
    texture: { width: 34, height: 14, path: 'M2 4h13M20 11h11' },
  },
  // Limestone: courses of stone
  3: {
    surface: 'bg-strata-3 text-strata-3-foreground',
    edge: 'fill-strata-3',
    edgePath: 'M0 16V10C38 5 92 13 148 9S232 2 286 7S356 13 400 6V16Z',
    texture: { width: 36, height: 20, path: 'M0 .5h36M0 10.5h36M9 .5v10M27 10.5v10' },
  },
  // Bedrock: crosses
  4: {
    surface: 'bg-strata-4 text-strata-4-foreground',
    edge: 'fill-strata-4',
    edgePath: 'M0 16V7C47 13 101 4 158 8S249 13 304 6S364 9 400 4V16Z',
    texture: { width: 26, height: 22, path: 'M5 2v6M2 5h6M18 13v6M15 16h6' },
  },
};

interface StrataLayerProps {
  /** 1 is the surface, 4 is the bedrock. */
  level: StrataLevel;
  children?: ReactNode;
  className?: string;
}

/** One layer of the cross-section that stands for the layered architecture. Stack several. */
export function StrataLayer({ level, children, className }: StrataLayerProps) {
  const patternId = useId();
  const { surface, edge, edgePath, texture } = STYLE_BY_LEVEL[level];

  return (
    <div className={cn('relative', surface, className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 400 16"
        preserveAspectRatio="none"
        className={cn('absolute inset-x-0 bottom-full -mb-px h-4 w-full', edge)}
      >
        <path d={edgePath} />
      </svg>
      <svg
        aria-hidden="true"
        className={cn(
          'absolute inset-0 size-full opacity-25',
          // Text stays readable because the texture only appears to the right of it.
          children && '[mask-image:linear-gradient(to_right,transparent_50%,black)]',
        )}
      >
        <pattern
          id={patternId}
          width={texture.width}
          height={texture.height}
          patternUnits="userSpaceOnUse"
        >
          <path d={texture.path} stroke="currentColor" strokeLinecap="round" strokeWidth="1.25" />
        </pattern>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
