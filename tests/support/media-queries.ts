const matchingQueries = new Set<string>();
const listeners = new Set<() => void>();

/** jsdom has no screen and no settings, so a test says which media queries match. */
export function setMediaQuery(query: string, isMatching: boolean): void {
  if (isMatching) matchingQueries.add(query);
  else matchingQueries.delete(query);

  listeners.forEach((listener) => listener());
}

export function resetMediaQueries(): void {
  matchingQueries.clear();
}

export function matchMedia(query: string): MediaQueryList {
  return {
    media: query,
    get matches() {
      return matchingQueries.has(query);
    },
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  } as unknown as MediaQueryList; // The app uses only these members.
}
