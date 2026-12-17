/**
 * Accepts only locations inside this app. Use it for redirect targets from the URL, so that a
 * crafted link cannot send people to another site after they sign in.
 */
export function isInternalPath(path: string): boolean {
  const { origin } = window.location;

  // "//evil.example" and "/\evil.example" start with a slash too, but point to another host.
  return path.startsWith('/') && URL.parse(path, origin)?.origin === origin;
}

/**
 * Accepts only http(s) links. Check every link that comes from user content or from an API with
 * this function: "javascript:" links run code when someone clicks them.
 */
export function isSafeExternalUrl(value: string): boolean {
  const url = URL.parse(value);

  return url !== null && ['https:', 'http:'].includes(url.protocol);
}
