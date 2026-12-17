/** Random enough for sample data. crypto.randomUUID() does not exist on a page without HTTPS. */
export function createId(prefix: string): string {
  return `${prefix}_${crypto.getRandomValues(new Uint32Array(2)).join('')}`;
}
