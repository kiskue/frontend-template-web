# Search engines and link previews

The browser builds every page of this app. Google runs the code as well and sees what people see. Many other programs run no code: the preview of a link in a chat, for example, only knows what is in `index.html`.

## Who appears in a search

| Address | Search engines | Where it says so |
| --- | --- | --- |
| The home page and other public pages | may show it | `createPublicPageHead()` in the route |
| Sign-in, registration, password reset | leave it out | `NO_INDEX` in `src/app/router/routes/_auth/route.tsx` |
| Everything behind the sign-in | leave it out | `NO_INDEX` in `src/app/router/routes/dashboard/route.tsx` |
| Unknown addresses | leave them out | `NO_INDEX` in the routes for "Page not found". The host answers with status 200, so the page has to say it. |
| Previews, dev and staging | leave everything out | a header that the host sends, see [CI/CD](CI-CD.md) |

New pages below `_auth` and `dashboard` need nothing: the layout speaks for them.

`noindex` is a request and not a lock. What nobody else may see needs a sign-in and a check on the server.

`public/robots.txt` blocks nothing, on purpose. A search engine that may not open a page cannot read the `noindex` in it, and [can still list its address](https://developers.google.com/search/docs/crawling-indexing/block-indexing).

## Add a public page

A file in `src/app/router/routes/_main/` is public. Its `head` describes it:

```tsx
// src/app/router/routes/_main/index.tsx
export const Route = createFileRoute('/_main/')({
  head: () => createPublicPageHead({ path: '/', description: APP_DESCRIPTION }),
  component: HomePage,
});
```

Only the home page has no title of its own. Every other page needs one:

```tsx unchecked
head: () =>
  createPublicPageHead({
    title: 'Prices',
    path: '/prices',
    description: 'What each plan costs, and what is in it.',
  }),
```

- The description can appear below the link in a search. Write one or two sentences about this page, and [not the same ones for every page](https://developers.google.com/search/docs/appearance/snippet).
- Link to the page with `<Link>`. Search engines [follow links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), but no buttons.
- Give it one `<h1>` that says what the page is about.

## Name the real address

A page often has several addresses: one with `?utm_source=` from a newsletter, and one at the host next to your own domain. Set the variable `VITE_PRODUCTION_URL`, and every public page names the address that counts (`<link rel="canonical">`). Without the variable, there is no such tag.

## Link previews

Whoever sends a link to the app sees its name and its description. They are the same for every page, and come from `src/lib/env.schema.ts` and `src/app/config/app-description.ts`. `vite.config.ts` writes them into `index.html`.

To add a picture, put a PNG file with 1200 x 630 pixels into `public/`. Then name it in `index.html`, with the full address of the real app:

```html
<meta property="og:image" content="https://app.example.com/preview.png" />
```

## Check the result

[Google Search Console](https://search.google.com/search-console) shows what Google knows about your domain. Enter an address under "URL inspection" to see the page the way Google does, after the code has run.

## What this cannot do

- **Programs without JavaScript see none of your texts.** In a [test of 2024](https://vercel.com/blog/the-rise-of-the-ai-crawler), most AI assistants were among them. If a blog, a shop or help pages have to be found everywhere, build these with a tool that sends finished HTML, and keep this app for what comes after the sign-in.
- **There is no sitemap.** A site with fewer than about 500 public pages that link to each other [does not need one](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview). With more, let your backend create it, because it knows all addresses, and add the line `Sitemap: https://app.example.com/sitemap.xml` to `public/robots.txt`.
