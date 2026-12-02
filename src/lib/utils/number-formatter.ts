export type NumberDisplayFormat = "auto" | "decimal" | "scientific" | "fraction";

/**
 * Formats a finite number cleanly for display, normalizing -0 to 0.
 * Rounding is strictly for display; internal computation retains full Float64 precision.
 */
export function formatNumber(
  value: number,
  precision = 6,
  format: NumberDisplayFormat = "auto"
): string {
  if (!Number.isFinite(value)) {
    if (Number.isNaN(value)) return "NaN";
    return value > 0 ? "∞" : "-∞";
  }

  const normalized = Math.abs(value) < 1e-15 ? 0 : value;
  if (normalized === 0) return "0";

  const clampedPrecision = Math.max(0, Math.min(15, Math.floor(precision)));

  if (format === "fraction") {
    const approx = toApproximateFraction(normalized);
    if (approx) return approx;
  }

  if (format === "scientific") {
    return normalized.toExponential(clampedPrecision);
  }

  const abs = Math.abs(normalized);

  if (format === "auto") {
    if (abs >= 1e7 || (abs > 0 && abs < 1e-4)) {
      return normalized.toExponential(Math.min(clampedPrecision, 6));
    }
    // Check if effectively an integer
    if (Math.abs(normalized - Math.round(normalized)) < 1e-12 && abs < 1e12) {
      return String(Math.round(normalized));
    }
    const fixed = normalized.toFixed(clampedPrecision);
    return trimTrailingZeros(fixed);
  }

  // decimal format
  const fixed = normalized.toFixed(clampedPrecision);
  return trimTrailingZeros(fixed);
}

function trimTrailingZeros(fixed: string): string {
  if (!fixed.includes(".")) return fixed;
  const trimmed = fixed.replace(/\.?0+$/, "");
  return trimmed === "-0" ? "0" : trimmed;
}

/**
 * Continued-fraction rational approximation for display only (clearly labeled as approximate in UI).
 */
export function toApproximateFraction(value: number, maxDenominator = 10000): string | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value) < 1e-15) return "0";
  if (Math.abs(value - Math.round(value)) < 1e-12 && Math.abs(value) < 1e12) {
    return String(Math.round(value));
  }

  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);
  let h1 = 1;
  let h0 = 0;
  let k1 = 0;
  let k0 = 1;
  let b = x;

  for (let iter = 0; iter < 32; iter++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxDenominator) break;
    h0 = h1;
    h1 = h2;
    k0 = k1;
    k1 = k2;
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }

  if (k1 === 0) return null;
  if (Math.abs(sign * (h1 / k1) - value) > 1e-6 * Math.max(1, Math.abs(value))) {
    return null;
  }
  const num = sign * h1;
  return k1 === 1 ? `${num}` : `${num}/${k1}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
