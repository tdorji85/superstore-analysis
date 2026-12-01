/** Format thousands as $X.XK, handling negatives with a true minus sign. */
export function fmtK(value: number, digits = 1): string {
  const sign = value < 0 ? "\u2212" : "";
  const abs = Math.abs(value);
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(digits)}K`;
  return `${sign}$${Math.round(abs)}`;
}

/** Money in millions, e.g. $2.30M */
export function fmtM(value: number, digits = 2): string {
  return `$${(value / 1e6).toFixed(digits)}M`;
}

/** Percent with a true minus sign. */
export function fmtPct(value: number, digits = 1): string {
  const sign = value < 0 ? "\u2212" : "";
  return `${sign}${Math.abs(value).toFixed(digits)}%`;
}

/** Signed percentage change with a leading arrow. */
export function fmtDelta(value: number, digits = 1): string {
  const up = value >= 0;
  return `${up ? "\u25B2" : "\u25BC"} ${Math.abs(value).toFixed(digits)}%`;
}
