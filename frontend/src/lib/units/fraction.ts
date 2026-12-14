const glyphs: [value: number, glyph: string, text: string][] = [
  [1 / 8, "⅛", "1/8"],
  [1 / 4, "¼", "1/4"],
  [1 / 3, "⅓", "1/3"],
  [3 / 8, "⅜", "3/8"],
  [1 / 2, "½", "1/2"],
  [5 / 8, "⅝", "5/8"],
  [2 / 3, "⅔", "2/3"],
  [3 / 4, "¾", "3/4"],
  [7 / 8, "⅞", "7/8"],
];

/** All eighths plus thirds. */
export const kitchen = glyphs.map(([value]) => value);
export const halves = [1 / 2];

function nearest(value: number, fractions: readonly number[]) {
  const whole = Math.floor(value);
  let best = whole;
  for (const part of [...fractions, 1]) {
    if (Math.abs(whole + part - value) < Math.abs(best - value)) best = whole + part;
  }
  return best;
}

/**
 * A whole number or fraction close to `value`, or undefined when none is within `tolerance`.
 * A whole number within 1% wins over a nearer fraction: 225 g reads better as 8 oz than 7⅞ oz.
 */
export function snap(value: number, fractions: readonly number[], tolerance: number) {
  if (value === 0) return 0;
  const close = (to: number, within: number) =>
    to > 0 && Math.abs(to - value) <= within * value ? to : undefined;
  return (
    close(Math.round(value), Math.min(0.01, tolerance)) ??
    close(nearest(value, fractions), tolerance)
  );
}

/** Recipe sites write ⅓ as 0.33 or 0.33333334, and ⅛ as 0.13. This gives back what they meant. */
export function unrounded(value: number) {
  const close = nearest(value, kitchen);
  return Math.abs(close - value) < 0.0051 ? close : value;
}

function split(value: number) {
  const whole = Math.floor(value + 1e-9);
  const match = glyphs.find(([part]) => Math.abs(whole + part - value) < 1e-9 * Math.max(1, value));
  return { whole, match };
}

/** 1.5 is "1½". Pass a value from `snap`. */
export function fractionText(value: number) {
  const { whole, match } = split(value);
  return match ? `${whole || ""}${match[1]}` : String(whole);
}

/** For an edit box: 1.5 is "1 1/2", and anything without a tidy fraction is a decimal. */
export function editText(value: number) {
  const { whole, match } = split(value);
  if (match) return whole ? `${whole} ${match[2]}` : match[2];
  return String(Number(value.toPrecision(6)));
}

/** Reads "1", "1.5", "1/2", "1 1/2", "½" and "1½". "" is null, anything else undefined. */
export function parseAmount(text: string): number | null | undefined {
  let plain = text.trim().replace(/⁄/g, "/");
  for (const [, glyph, written] of glyphs) plain = plain.replace(glyph, ` ${written}`);
  plain = plain.trim();
  if (plain === "") return null;
  const match = /^(?:(\d+(?:\.\d+)?|\.\d+)(?:\s+|$))?(?:(\d+)\s*\/\s*(\d+))?$/.exec(plain);
  if (!match) return undefined;
  const [, whole, top, bottom] = match;
  const part = top && bottom ? Number(top) / Number(bottom) : 0;
  return Number.isFinite(part) ? Number(whole ?? 0) + part : undefined;
}
