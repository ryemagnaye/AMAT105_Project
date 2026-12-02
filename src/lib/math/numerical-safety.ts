export type WarningSeverity = "info" | "warning" | "error";

export interface NumericalWarning {
  code:
    | "ZERO_PIVOT"
    | "NEAR_ZERO_PIVOT"
    | "SINGULAR_MATRIX"
    | "ILL_CONDITIONED"
    | "DETERMINANT_OVERFLOW"
    | "DETERMINANT_UNDERFLOW"
    | "LARGE_GROWTH_FACTOR";
  severity: WarningSeverity;
  message: string;
  stage?: number;
  row?: number;
  col?: number;
}

export function validateSquareMatrixData(
  data: Float64Array,
  n: number
): { valid: boolean; error?: string } {
  if (!Number.isInteger(n) || n < 1) {
    return { valid: false, error: `Matrix dimension must be a positive integer (got ${n}).` };
  }
  if (data.length !== n * n) {
    return {
      valid: false,
      error: `Expected ${n * n} entries for a ${n}×${n} matrix, but received ${data.length}.`,
    };
  }
  for (let i = 0; i < data.length; i++) {
    if (!Number.isFinite(data[i])) {
      const r = Math.floor(i / n) + 1;
      const c = (i % n) + 1;
      return {
        valid: false,
        error: `Non-finite value at row ${r}, column ${c}. All entries must be finite real numbers.`,
      };
    }
  }
  return { valid: true };
}
