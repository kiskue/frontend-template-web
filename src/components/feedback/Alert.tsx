import { cva, type VariantProps } from 'class-variance-authority';
import {
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

const alertVariants = cva('flex gap-3 rounded-md border px-3.5 py-3 text-sm', {
  variants: {
    variant: {
      info: 'border-info/30 bg-info/8 [&>svg]:text-info',
      success: 'border-success/30 bg-success/8 [&>svg]:text-success',
      warning: 'border-warning/30 bg-warning/8 [&>svg]:text-warning',
      destructive: 'border-destructive/30 bg-destructive/8 [&>svg]:text-destructive',
    },
  },
});

type AlertVariant = NonNullable<VariantProps<typeof alertVariants>['variant']>;

const ICONS: Record<AlertVariant, LucideIcon> = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  destructive: CircleAlertIcon,
};

interface AlertProps {
  variant: AlertVariant;
  title?: string;
  children?: ReactNode;
  /** Set this when the message appears in response to an action, so that screen readers read it. */
  isAnnounced?: boolean;
  className?: string;
}

/** A message inside the page. Use a toast for a short confirmation that needs no reaction. */
export function Alert({ variant, title, children, isAnnounced = false, className }: AlertProps) {
  const Icon = ICONS[variant];

  return (
    <div
      role={isAnnounced ? 'alert' : undefined}
      className={cn(alertVariants({ variant }), className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
