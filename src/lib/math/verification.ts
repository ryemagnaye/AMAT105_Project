import { frobeniusNorm } from "./matrix-storage";
import { verificationTolerance } from "./tolerance";

export interface VerificationResult {
  readonly status: "verified" | "failed" | "cancelled";
  readonly n: number;
  readonly expected: Float64Array; // A or PA
  readonly reconstructed: Float64Array; // L * U
  readonly residual: Float64Array; // expected - L * U
  readonly maxAbsResidual: number;
  readonly frobeniusResidual: number;
  readonly relativeResidual: number;
  readonly tolerance: number;
  readonly verified: boolean;
  readonly durationMs: number;
}

export interface VerificationOptions {
  onProgress?: (percent: number) => void;
  shouldCancel?: () => boolean;
}

/**
 * Verifies LU decomposition by computing LU = L * U and comparing against
 * A (for unpivoted) or PA (for partial pivoting).
 * Exploits triangular structure of L (lower) and U (upper) for ~2x speedup.
 */
export function verifyLUDecomposition(
  A: Float64Array,
  L: Float64Array,
  U: Float64Array,
  perm: Int32Array,
  n: number,
  options: VerificationOptions = {}
): VerificationResult {
  const startTime = performance.now();
  const expected = new Float64Array(n * n);
  const reconstructed = new Float64Array(n * n);
  const residual = new Float64Array(n * n);

  // Build expected = P * A
  for (let r = 0; r < n; r++) {
    const srcRow = perm[r];
    const dstOff = r * n;
    const srcOff = srcRow * n;
    for (let c = 0; c < n; c++) {
      expected[dstOff + c] = A[srcOff + c];
    }
  }

  let maxAbsResidual = 0;
  const progressStep = Math.max(1, Math.floor(n / 25));

  for (let r = 0; r < n; r++) {
    if (options.shouldCancel?.()) {
      return {
        status: "cancelled",
        n,
        expected,
        reconstructed,
        residual,
        maxAbsResidual: 0,
        frobeniusResidual: 0,
        relativeResidual: 0,
        tolerance: 0,
        verified: false,
        durationMs: performance.now() - startTime,
      };
    }

    const rOff = r * n;
    for (let c = 0; c < n; c++) {
      // L[r, k] is non-zero only for k <= r; U[k, c] is non-zero only for k <= c
      const kMax = r < c ? r : c;
      let sum = 0;
      for (let k = 0; k <= kMax; k++) {
        sum += L[rOff + k] * U[k * n + c];
      }
      reconstructed[rOff + c] = sum;
      const diff = expected[rOff + c] - sum;
      residual[rOff + c] = diff;
      const absDiff = Math.abs(diff);
      if (absDiff > maxAbsResidual) {
        maxAbsResidual = absDiff;
      }
    }

    if (options.onProgress && (r % progressStep === 0 || r === n - 1)) {
      options.onProgress(Math.round(((r + 1) / n) * 100));
    }
  }

  const expectedNorm = frobeniusNorm(expected);
  const reconstructedNorm = frobeniusNorm(reconstructed);
  const frobeniusResidual = frobeniusNorm(residual);
  const relativeResidual = frobeniusResidual / Math.max(1, expectedNorm);
  const tolerance = verificationTolerance(n, expectedNorm, reconstructedNorm);

  // Use relative residual and scale-aware max residual check
  const verified =
    Number.isFinite(maxAbsResidual) &&
    Number.isFinite(relativeResidual) &&
    (relativeResidual <= tolerance || maxAbsResidual <= tolerance);

  return {
    status: verified ? "verified" : "failed",
    n,
    expected,
    reconstructed,
    residual,
    maxAbsResidual,
    frobeniusResidual,
    relativeResidual,
    tolerance,
    verified,
    durationMs: performance.now() - startTime,
  };
}
