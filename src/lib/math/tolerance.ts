/**
 * Scale-aware numerical tolerances for IEEE 754 double-precision LU decomposition.
 */

export function isExactZero(value: number): boolean {
  return value === 0;
}

export function nearZeroPivotThreshold(matrixScale: number): number {
  return 1e-12 * Math.max(1, matrixScale);
}

export function isNearZeroPivot(value: number, matrixScale: number): boolean {
  if (value === 0) return false;
  return Math.abs(value) < nearZeroPivotThreshold(matrixScale);
}

export function verificationTolerance(
  n: number,
  expectedNorm: number,
  reconstructedNorm: number
): number {
  const scale = Math.max(1, expectedNorm, reconstructedNorm);
  // Allow modest growth with n * eps, with a floor of 1e-9 for small matrices
  return Math.max(1e-9, n * Number.EPSILON * scale * 256);
}

export function singularDeterminantThreshold(matrixScale: number, n: number): number {
  if (matrixScale === 0) return 0;
  return Math.pow(matrixScale, n) * Number.EPSILON * Math.max(10, n);
}
