import { Badge } from '@/components/ui/badge';
import { env } from '@/lib/env';

function getEnvironmentLabel(): string | null {
  if (env.isApiMockingEnabled) return 'Demo';

  // The same build runs everywhere, so only the address tells where this is.
  const isTest = env.productionOrigin !== null && env.productionOrigin !== window.location.origin;

  return isTest ? 'Test' : null;
}

/**
 * Tells people when nothing they do here is real. Every layout has it in its header, so that nobody
 * takes a test system for the real one, or the other way round.
 */
export function EnvironmentBadge({ className }: { className?: string }) {
  const label = getEnvironmentLabel();

  return (
    label && (
      <Badge variant="warning" className={className}>
        {label}
      </Badge>
    )
  );
}
