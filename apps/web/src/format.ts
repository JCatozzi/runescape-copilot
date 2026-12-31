/** 1,234 */
export const full = (n: number): string => Math.round(n).toLocaleString("en-US");

/** 950, 12.3k, 1.15m, with a plus sign when asked. */
export function short(n: number, sign = false): string {
  const a = Math.abs(n);
  const text =
    a >= 999_950 ? `${(a / 1e6).toFixed(2)}m` : a >= 10_000 ? `${(a / 1e3).toFixed(1)}k` : full(a);
  return (n < 0 && text !== "0" ? "-" : sign && n > 0 ? "+" : "") + text;
}

export const tone = (n: number): string => (n < 0 ? "text-down" : "text-up");
