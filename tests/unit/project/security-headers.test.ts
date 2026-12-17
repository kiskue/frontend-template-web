import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { securityHeaders } from '../../../config/security-headers';

interface VercelConfig {
  headers: { source: string; headers: { key: string; value: string }[] }[];
}

describe('the copies of the security headers', () => {
  it('are the same in vercel.json', () => {
    const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig;
    const pageHeaders = headers.find(({ source }) => source === '/(.*)')?.headers ?? [];

    expect(Object.fromEntries(pageHeaders.map(({ key, value }) => [key, value]))).toEqual(
      securityHeaders,
    );
  });

  it.each(Object.entries(securityHeaders))('include %s in netlify.toml', (name, value) => {
    expect(readFileSync('netlify.toml', 'utf8')).toContain(`\n    ${name} = "${value}"\n`);
  });

  it.each(Object.entries(securityHeaders))('include %s in the nginx example', (name, value) => {
    expect(readFileSync('docs/CI-CD.md', 'utf8')).toContain(
      `add_header ${name} "${value}" always;`,
    );
  });
});

describe('a file that does not exist', () => {
  // Both hosts choose the headers by the address, before they look for the file. With a long life for
  // "/assets/", browsers would remember a missing file even after an older version has brought it back.
  it.each(['vercel.json', 'netlify.toml'])('is not remembered because of %s', (file) => {
    expect(readFileSync(file, 'utf8')).not.toMatch(/cache-control/i);
  });
});

describe('the Content-Security-Policy', () => {
  it('never allows scripts that are written into the page or built from text', () => {
    const scriptSources = /script-src ([^;]+)/.exec(securityHeaders['Content-Security-Policy']);

    expect(scriptSources?.[1]).toBe("'self'");
  });
});
