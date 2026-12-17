import type { MouseEvent } from 'react';

export const MAIN_CONTENT_ID = 'main-content';

/** Lets keyboard users jump over the navigation. It is the first thing the Tab key reaches. */
export function SkipLink() {
  function focusContent(event: MouseEvent) {
    // Following the link would replace what is behind the "#", and a page can keep something there.
    event.preventDefault();
    document.getElementById(MAIN_CONTENT_ID)?.focus();
  }

  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      onClick={focusContent}
      className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-label text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to main content
    </a>
  );
}
