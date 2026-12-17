# Preventing XSS

## Problem

Cross-site scripting means that text from one person runs as code in the browser of another. The code can do everything that the victim can do in the app: read their data, change it, or show a fake sign-in form.

## Incorrect implementation

```tsx incorrect
function Comment({ comment }: { comment: Comment }) {
  return (
    <article>
      <div dangerouslySetInnerHTML={{ __html: comment.text }} />
      <a href={comment.website} target="_blank">
        {comment.author}
      </a>
    </article>
  );
}
```

Two ways in:

- `comment.text` is `<img src="x" onerror="sendCookiesToAttacker()">`.
- `comment.website` is `javascript:sendDataToAttacker()`. React does not check addresses for you.

## Recommended implementation

Show text as text. React escapes it, so `<img ...>` appears on the page and does nothing. Links go through a component that checks them:

```tsx
// src/components/shared/ExternalLink.tsx
export function ExternalLink({ href, children }: ExternalLinkProps) {
  if (!isSafeExternalUrl(href)) return <>{children}</>;
```

```ts
// src/lib/utils/url.ts
export function isSafeExternalUrl(value: string): boolean {
  const url = URL.parse(value);

  return url !== null && ['https:', 'http:'].includes(url.protocol);
}
```

## Explanation

There are three lines of defense, and each one covers mistakes in the one before:

1. **React escapes everything in `{curly braces}`.** This covers almost all text.
2. **ESLint stops the exceptions**: `dangerouslySetInnerHTML`, `eval`, `new Function`, `javascript:` and links with `target="_blank"` outside of `ExternalLink`.
3. **The Content-Security-Policy** allows scripts only from our own server. Code that is written into the page does not run, even when both others have failed. `tests/e2e/security.spec.ts` proves it.

The check lists what is allowed, and not what is forbidden. A list of forbidden addresses always misses one: `JavaScript:`, `data:`, or one with a line break in the middle.

## When to use

Treat every value as foreign that did not come from your own code: names, comments, file names, search parameters, and answers of an API, including your own. Somebody typed them once.

## When not to use

- Do not remove `<` and `>` from texts before you save them. "a < b" is a normal sentence. Escaping belongs to the moment of display, and React does it.
- Do not check addresses inside of your own app with `isSafeExternalUrl`. Use the typed `Link` of the router for them, and `isInternalPath` for an address that comes from the URL.

## Working TypeScript example

A review with line breaks and an optional link. It needs no HTML at all:

```tsx
// src/features/products/components/ProductReview.tsx
import { ExternalLink } from '@/components/shared/ExternalLink';

interface Review {
  author: string;
  text: string;
  website: string | null;
}

export function ProductReview({ review }: { review: Review }) {
  return (
    <article className="space-y-1">
      <h3 className="text-label">{review.author}</h3>
      {/* Line breaks come from CSS, so nobody has to turn them into <br>. */}
      <p className="wrap-break-word whitespace-pre-line">{review.text}</p>
      {review.website !== null && <ExternalLink href={review.website}>Website</ExternalLink>}
    </article>
  );
}
```

```tsx
// tests/components/ProductReview.test.tsx
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ProductReview } from '@/features/products/components/ProductReview';

it('shows code as text and drops a link that contains code', () => {
  const text = '<img src="x" onerror="alert(1)">';
  const website = ['javascript', 'alert(1)'].join(':');

  render(<ProductReview review={{ author: 'Ada', text, website }} />);

  expect(screen.getByText(text)).toBeInTheDocument();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
```

**If you really have to show HTML**, for example from an editor, clean it right before you show it. Use [DOMPurify](https://github.com/cure53/DOMPurify), allow only what you need, and keep it in one component:

```tsx unchecked
import DOMPurify from 'dompurify';

const ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'h3'];

export function RichText({ html }: { html: string }) {
  const safeHtml = DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR: [] });

  // eslint-disable-next-line no-restricted-syntax -- The one place for HTML, cleaned in the line above.
  return <div dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
```

The server should clean it as well. Never write such a filter yourself.
