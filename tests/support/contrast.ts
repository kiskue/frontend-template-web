type Rgb = [red: number, green: number, blue: number];

const OKLCH_PATTERN = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/;

/** Converts a color to linear-light sRGB, where brightness can be added up. */
function toLinearRgb(color: string): Rgb {
  const [, lightness, chroma, hue] = OKLCH_PATTERN.exec(color)?.map(Number) ?? [];
  if (lightness === undefined || chroma === undefined || hue === undefined) {
    throw new Error(`Cannot read the color "${color}". Write it as oklch(L C H).`);
  }

  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

function getLuminance(color: string): number {
  const [red, green, blue] = toLinearRgb(color).map((value) => Math.min(1, Math.max(0, value)));

  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

/** Returns the WCAG contrast ratio of two colors, from 1 (equal) to 21 (black on white). */
export function getContrast(firstColor: string, secondColor: string): number {
  const luminances = [getLuminance(firstColor), getLuminance(secondColor)];

  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
}
