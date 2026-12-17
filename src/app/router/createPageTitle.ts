import { env } from '@/lib/env';

/** Returns the `head` of a route: the name of the page first, because tabs cut off the end. */
export function createPageTitle(pageName: string) {
  return { meta: [{ title: `${pageName} - ${env.appName}` }] };
}

/** Asks search engines to leave a page out. In the `head` of a layout, it counts for all its pages. */
export const NO_INDEX = { name: 'robots', content: 'noindex' };

interface PublicPage {
  /** Leave it out for the home page. Its title is the name of the app. */
  title?: string;
  /** The text below the link in a search engine: one or two sentences. */
  description: string;
  /** The address without parameters, for example "/prices". */
  path: string;
}

/** Returns the `head` of a page that search engines may show. */
export function createPublicPageHead({ title, description, path }: PublicPage) {
  const { productionOrigin } = env;

  return {
    meta: [
      ...(title ? createPageTitle(title).meta : []),
      { name: 'description', content: description },
    ],
    // The same page has many addresses, with parameters or at the host. This names the one to show.
    links: productionOrigin ? [{ rel: 'canonical', href: `${productionOrigin}${path}` }] : [],
  };
}
