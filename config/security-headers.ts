/**
 * Security headers for the static files of the production build.
 *
 * `vite preview` and the end-to-end tests use them directly. Hosting providers cannot import
 * TypeScript, so vercel.json and netlify.toml repeat the values; a unit test fails when they drift.
 */
const contentSecurityPolicy = {
  'default-src': ["'self'"],
  'script-src': ["'self'"],
  // Radix UI and Sonner insert <style> elements at runtime. Only styles are allowed inline, never scripts.
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'"],
  // Add the API origin here when it differs from the origin that serves the application.
  'connect-src': ["'self'"],
  'worker-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
} as const;

function serializePolicy(policy: Record<string, readonly string[]>): string {
  return Object.entries(policy)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ');
}

export const securityHeaders = {
  'Content-Security-Policy': serializePolicy(contentSecurityPolicy),
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // Browsers ignore this one on http://localhost. Elsewhere they switch to HTTPS for a year.
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};
