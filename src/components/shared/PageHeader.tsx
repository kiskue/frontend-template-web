import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** The main things to do on this page. They wrap below the title on small screens. */
  actions?: ReactNode;
}

/** The heading of a page. Every page has exactly one. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 space-y-1">
        <h1 className="text-title text-balance wrap-break-word">{title}</h1>
        {description && (
          <div className="max-w-prose wrap-break-word text-muted-foreground">{description}</div>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
