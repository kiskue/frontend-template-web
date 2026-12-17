const READABLE_STEPS = [1, 2, 5, 10];

/**
 * Returns the labels of a value axis: whole numbers from 0 to at least `maxValue`, in steps of 1, 2
 * or 5 (or 10, 20, 50 and so on) that people can read between.
 */
export function getAxisTicks(maxValue: number, maxStepCount = 4): number[] {
  const minimumStep = Math.max(1, maxValue / maxStepCount);
  const magnitude = 10 ** Math.floor(Math.log10(minimumStep));
  const step =
    magnitude * (READABLE_STEPS.find((factor) => factor * magnitude >= minimumStep) ?? 10);
  const stepCount = Math.max(1, Math.ceil(maxValue / step));

  return Array.from({ length: stepCount + 1 }, (_, index) => index * step);
}
