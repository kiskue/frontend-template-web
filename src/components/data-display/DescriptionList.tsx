import type { ReactNode } from 'react';

/** Pairs of a name and a value, such as the properties of one record. */
export function DescriptionList({ children }: { children: ReactNode }) {
  return <dl className="divide-y">{children}</dl>;
}

interface DescriptionItemProps {
  label: string;
  children: ReactNode;
}

export function DescriptionItem({ label, children }: DescriptionItemProps) {
  return (
    <div className="grid gap-x-6 gap-y-0.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[11rem_1fr]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-break-word whitespace-pre-line">{children}</dd>
    </div>
  );
}
