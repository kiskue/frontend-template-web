/** What search engines read in the head of the page. Testing Library only finds what people see. */
export function readHead() {
  const read = (selector: string, attribute: string) =>
    document.head.querySelector(selector)?.getAttribute(attribute) ?? null;

  return {
    robots: read('meta[name="robots"]', 'content'),
    description: read('meta[name="description"]', 'content'),
    canonical: read('link[rel="canonical"]', 'href'),
  };
}
