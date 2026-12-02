/**
 * Safe numeric input parser.
 * Accepts integers, negative numbers (including Unicode minus '−'), decimals,
 * fractions (e.g. "1/3", "-5/2"), and scientific notation (e.g. "1e-6", "2.5e+8").
 * Rejects invalid expressions, division by zero, Infinity, NaN.
 * Never uses eval() or new Function().
 */

export interface ParseNumberResult {
  valid: boolean;
  value: number;
  error?: string;
}

const DECIMAL_OR_SCI_REGEX = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const FRACTION_REGEX = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*\/\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/;

export function normalizeNumericString(raw: string): string {
  return raw
    .trim()
    .replace(/\u2212|\u2013|\u2014/g, "-") // Unicode minus / en-dash / em-dash -> ASCII hyphen
    .replace(/,/g, ""); // Strip thousands separators if pasted
}

export function parseMatrixNumber(raw: string): ParseNumberResult {
  const cleaned = normalizeNumericString(raw);
  if (cleaned.length === 0) {
    return { valid: false, value: NaN, error: "Cell cannot be empty." };
  }

  const lower = cleaned.toLowerCase();
  if (lower === "nan" || lower === "infinity" || lower === "+infinity" || lower === "-infinity" || lower === "inf" || lower === "-inf") {
    return { valid: false, value: NaN, error: `Non-finite value "${raw.trim()}" is not allowed.` };
  }

  // Check fraction first
  const fracMatch = cleaned.match(FRACTION_REGEX);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den)) {
      return { valid: false, value: NaN, error: `Invalid fraction "${raw.trim()}".` };
    }
    if (den === 0) {
      return { valid: false, value: NaN, error: `Division by zero in "${raw.trim()}".` };
    }
    const result = num / den;
    if (!Number.isFinite(result)) {
      return { valid: false, value: NaN, error: `Fraction "${raw.trim()}" overflows finite range.` };
    }
    return { valid: true, value: Object.is(result, -0) ? 0 : result };
  }

  // Check decimal or scientific notation
  if (!DECIMAL_OR_SCI_REGEX.test(cleaned)) {
    return {
      valid: false,
      value: NaN,
      error: `Invalid numeric value "${raw.trim()}". Use integers, decimals, fractions (a/b), or scientific notation (1e-6).`,
    };
  }

  const value = Number(cleaned);
  if (!Number.isFinite(value)) {
    return { valid: false, value: NaN, error: `Value "${raw.trim()}" is out of finite floating-point range.` };
  }

  return { valid: true, value: Object.is(value, -0) ? 0 : value };
}
