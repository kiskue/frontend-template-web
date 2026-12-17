import {
  CircleCheckIcon,
  InfoIcon,
  OctagonXIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

import { Spinner } from '@/components/ui/spinner';

interface ToasterProps {
  theme: 'light' | 'dark';
}

function ToastIcon({ icon: Icon, className }: { icon: LucideIcon; className: string }) {
  return <Icon aria-hidden="true" className={`size-4 ${className}`} />;
}

/** Renders the messages sent with `toast()` from sonner. Mount it once. */
export function Toaster({ theme }: ToasterProps) {
  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      // Above the navigation of a phone, and next to its notch. See globals.css.
      offset={{
        bottom: 'calc(var(--bottom-inset) + 1.5rem)',
        right: 'max(1.5rem, env(safe-area-inset-right))',
      }}
      mobileOffset={{ bottom: 'calc(var(--bottom-inset) + 1rem)' }}
      closeButton
      icons={{
        success: <ToastIcon icon={CircleCheckIcon} className="text-success" />,
        info: <ToastIcon icon={InfoIcon} className="text-info" />,
        warning: <ToastIcon icon={TriangleAlertIcon} className="text-warning" />,
        error: <ToastIcon icon={OctagonXIcon} className="text-destructive" />,
        loading: <Spinner />,
      }}
      toastOptions={{
        classNames: {
          toast: 'bg-popover! text-popover-foreground! border-border! font-sans! rounded-md!',
          description: 'text-muted-foreground!',
          closeButton:
            'bg-popover! text-popover-foreground! border-border! pointer-coarse:after:absolute pointer-coarse:after:-inset-3',
        },
      }}
    />
  );
}
