import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const html = readFileSync('index.html', 'utf8');
const namedFiles = [...html.matchAll(/(?:href|src)="\/([^"]+)"/g)].map(([, file = '']) => file);

describe('the files next to the app', () => {
  // A host answers a missing file with index.html and status 200, so nobody would notice.
  it.each(namedFiles)('has the file %s that index.html names', (file) => {
    expect([file, `public/${file}`].some(existsSync)).toBe(true);
  });

  it('has an icon for Safari and for the home screen, in the size that iPhones ask for', () => {
    expect(namedFiles).toContain('apple-touch-icon.png');
    const icon = readFileSync('public/apple-touch-icon.png');

    expect(icon.subarray(1, 4).toString()).toBe('PNG');
    expect([icon.readUInt32BE(16), icon.readUInt32BE(20)]).toEqual([180, 180]);
  });

  // A search engine never opens a blocked page, so it would not see that the page asks to be left out.
  it('blocks no page in robots.txt', () => {
    expect(readFileSync('public/robots.txt', 'utf8')).not.toMatch(/^Disallow: *\S/m);
  });
});
