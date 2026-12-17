import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge has to know the custom type scale from styles/tokens.css. Otherwise it takes
 * `text-title` for a color and drops it when a real text color follows.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['display', 'title', 'heading', 'figure', 'body', 'label', 'caption'],
    },
  },
});

/** Joins class names and lets later Tailwind utilities win over earlier, conflicting ones. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
