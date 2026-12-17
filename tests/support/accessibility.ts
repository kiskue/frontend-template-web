import { run } from 'axe-core';

/**
 * Returns the accessibility problems that axe finds in an element, as readable text. It cannot see
 * colors here, because jsdom does not draw anything. The end-to-end tests check the real pages.
 */
export async function findAccessibilityProblems(element: Element): Promise<string[]> {
  const { violations } = await run(element, { rules: { 'color-contrast': { enabled: false } } });

  return violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.html}`));
}
