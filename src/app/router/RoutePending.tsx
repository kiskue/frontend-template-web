import { LoadingState } from '@/components/feedback/LoadingState';

/** Shown when a page takes longer than a moment to load. */
export function RoutePending() {
  return <LoadingState label="Loading page" className="min-h-[60dvh]" />;
}
