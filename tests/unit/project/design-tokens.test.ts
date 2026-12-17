import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { getContrast } from '@tests/support/contrast';

/** WCAG 2.2 AA: 4.5 for text (1.4.3), 3 for the parts of a control or a chart (1.4.11). */
const TEXT_CONTRAST = 4.5;
const GRAPHIC_CONTRAST = 3;

const css = readFileSync('src/styles/tokens.css', 'utf8');

function readColors(selector: string): Map<string, string> {
  const block = css.split(`\n${selector} {`)[1]?.split('\n}')[0] ?? '';

  return new Map(
    [...block.matchAll(/--([\w-]+): (oklch\([^)]+\));/g)].map(([, name = '', color = '']) => [
      name,
      color,
    ]),
  );
}

/** Text that is also used outside of its own surface: [text, surface]. */
const MORE_TEXT_PAIRS = [
  ['foreground', 'background'],
  ['foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ...['primary', 'destructive', 'success', 'warning', 'info'].flatMap((color) => [
    [color, 'background'],
    [color, 'card'],
  ]),
];

const GRAPHIC_PAIRS = [
  ...['input', 'ring'].flatMap((line) => [
    [line, 'background'],
    [line, 'card'],
  ]),
  ['sidebar-ring', 'sidebar'],
  ['marker', 'sidebar-accent'],
  ...[1, 2, 3, 4, 5].map((index) => [`chart-${index}`, 'card']),
];

describe.each([
  ['light', ':root'],
  ['dark', '.dark'],
])('the %s theme', (theme, selector) => {
  const colors = readColors(selector);
  const ownTextPairs = [...colors.keys()]
    .filter((name) => colors.has(`${name}-foreground`))
    .map((name) => [`${name}-foreground`, name]);

  function getPairContrast(name: string, surface: string) {
    return getContrast(colors.get(name) ?? '', colors.get(surface) ?? '');
  }

  it.each([...ownTextPairs, ...MORE_TEXT_PAIRS])('keeps %s readable on %s', (text, surface) => {
    expect(getPairContrast(text, surface)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it('has the same background in index.html, for the bar of the browser', () => {
    const html = readFileSync('index.html', 'utf8').replaceAll(/\s+/g, ' ');

    expect(html).toContain(
      `content="${colors.get('background')}" media="(prefers-color-scheme: ${theme})"`,
    );
  });

  it.each(GRAPHIC_PAIRS)('keeps %s visible on %s', (graphic, surface) => {
    expect(getPairContrast(graphic, surface)).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
  });
});

describe('getContrast', () => {
  it('agrees with the known values', () => {
    expect(getContrast('oklch(0 0 0)', 'oklch(1 0 0)')).toBeCloseTo(21, 1);
    expect(getContrast('oklch(0.5 0.1 200)', 'oklch(0.5 0.1 200)')).toBe(1);
  });
});
