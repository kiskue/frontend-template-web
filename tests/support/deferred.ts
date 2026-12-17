/** Returns a promise together with the function that resolves it, so that a test sets the pace. */
export function createDeferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
}
