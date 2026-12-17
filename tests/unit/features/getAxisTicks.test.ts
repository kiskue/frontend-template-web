import { describe, expect, it } from 'vitest';

import { getAxisTicks } from '@/features/dashboard/utils/getAxisTicks';

describe('getAxisTicks', () => {
  it.each([
    [0, [0, 1]],
    [3, [0, 1, 2, 3]],
    [6, [0, 2, 4, 6]],
    [17, [0, 5, 10, 15, 20]],
    [90, [0, 50, 100]],
    [1234, [0, 500, 1000, 1500]],
  ])('covers %i with round steps', (maxValue, expected) => {
    expect(getAxisTicks(maxValue)).toEqual(expected);
  });
});
