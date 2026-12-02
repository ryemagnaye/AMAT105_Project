import { computeDeterminantFromU } from "./determinant";
import { createIdentityMatrix, maxAbsValue } from "./matrix-storage";
import { type NumericalWarning, validateSquareMatrixData } from "./numerical-safety";
import { isExactZero, isNearZeroPivot } from "./tolerance";
import type {
  LUDecompositionOptions,
  LUDecompositionResult,
  LUOperation,
  MatrixCheckpoint,
} from "./lu-types";

function getCheckpointInterval(n: number): number {
  if (n <= 15) return 1;
  if (n <= 60) return 5;
  if (n <= 150) return 15;
  if (n <= 400) return 50;
  return 0; // Disable checkpoints for very large matrices to save memory
}

/**
 * LU Decomposition (Forward Gaussian Elimination without Pivoting).
 * Based on the Institute of Computer Science, UPLB Numerical and Symbolic Computation method.
 *
 * Computes A = LU where L is unit lower triangular and U is upper triangular.
 * Preserves exact zero-pivot stopping behavior.
 */
export function decomposeWithoutPivoting(
  inputA: Float64Array,
  n: number,
  options: LUDecompositionOptions = {}
): LUDecompositionResult {
  const startTime = performance.now();
  const validation = validateSquareMatrixData(inputA, n);
  if (!validation.valid) {
    return {
      status: "error",
      method: "no_pivoting",
      n,
      A: new Float64Array(inputA),
      L: new Float64Array(0),
      U: new Float64Array(0),
      perm: new Int32Array(0),
      rowExchanges: 0,
      operations: [],
      checkpoints: [],
      totalEliminationOps: 0,
      determinant: null,
      warnings: [],
      durationMs: performance.now() - startTime,
      errorMessage: validation.error,
    };
  }

  const recordHistory = options.recordHistory ?? true;
  const recordCheckpoints = options.recordCheckpoints ?? (n <= 400);
  const checkpointInterval = recordCheckpoints ? getCheckpointInterval(n) : 0;

  const A = new Float64Array(inputA);
  const L = createIdentityMatrix(n).data;
  const U = new Float64Array(inputA);
  const perm = new Int32Array(n);
  for (let i = 0; i < n; i++) perm[i] = i;

  const operations: LUOperation[] = [];
  const checkpoints: MatrixCheckpoint[] = [];
  const warnings: NumericalWarning[] = [];
  const scaleA = maxAbsValue(A);
  let totalEliminationOps = 0;

  if (checkpointInterval > 0) {
    checkpoints.push({
      afterStage: -1,
      afterOperationIndex: -1,
      L: new Float64Array(L),
      U: new Float64Array(U),
      perm: new Int32Array(perm),
    });
  }

  const totalStages = Math.max(0, n - 1);

  for (let i = 0; i < n - 1; i++) {
    if (options.shouldCancel?.()) {
      return {
        status: "cancelled",
        method: "no_pivoting",
        n,
        A,
        L,
        U,
        perm,
        rowExchanges: 0,
        operations,
        checkpoints,
        totalEliminationOps,
        determinant: null,
        warnings,
        durationMs: performance.now() - startTime,
      };
    }

    const pivot = U[i * n + i];

    if (isExactZero(pivot)) {
      warnings.push({
        code: "ZERO_PIVOT",
        severity: "error",
        message: `Zero pivot encountered at U[${i + 1}, ${i + 1}]. Forward elimination without pivoting cannot continue without a row exchange.`,
        stage: i,
        row: i,
        col: i,
      });

      return {
        status: "zero_pivot",
        method: "no_pivoting",
        n,
        A,
        L,
        U,
        perm,
        rowExchanges: 0,
        operations,
        checkpoints,
        totalEliminationOps,
        stoppedAt: { stage: i, pivotRow: i, pivotCol: i },
        determinant: null,
        warnings,
        durationMs: performance.now() - startTime,
      };
    }

    if (isNearZeroPivot(pivot, scaleA)) {
      warnings.push({
        code: "NEAR_ZERO_PIVOT",
        severity: "warning",
        message: `Near-zero pivot (${pivot.toExponential(3)}) at U[${i + 1}, ${i + 1}] may amplify round-off errors. Consider partial pivoting.`,
        stage: i,
        row: i,
        col: i,
      });
    }

    const pivotRowOffset = i * n;

    for (let j = i + 1; j < n; j++) {
      const targetRowOffset = j * n;
      const targetEntry = U[targetRowOffset + i];
      const multiplier = targetEntry / pivot;

      L[targetRowOffset + i] = multiplier;
      U[targetRowOffset + i] = 0;

      if (multiplier !== 0) {
        for (let k = i + 1; k < n; k++) {
          U[targetRowOffset + k] = U[targetRowOffset + k] - multiplier * U[pivotRowOffset + k];
        }
      }

      if (recordHistory) {
        operations.push({
          type: "eliminate",
          index: operations.length,
          stage: i,
          pivotRow: i,
          targetRow: j,
          pivotValue: pivot,
          targetEntry,
          multiplier,
          isZeroMultiplier: multiplier === 0,
        });
      }
      totalEliminationOps++;
    }

    if (checkpointInterval > 0 && ((i + 1) % checkpointInterval === 0 || i === n - 2)) {
      checkpoints.push({
        afterStage: i,
        afterOperationIndex: operations.length - 1,
        L: new Float64Array(L),
        U: new Float64Array(U),
        perm: new Int32Array(perm),
      });
    }

    if (options.onProgress && (i % Math.max(1, Math.floor(totalStages / 50)) === 0 || i === n - 2)) {
      options.onProgress({
        stage: i + 1,
        totalStages,
        percent: totalStages > 0 ? Math.round(((i + 1) / totalStages) * 100) : 100,
      });
    }
  }

  const determinant = computeDeterminantFromU(U, n, 0);
  if (determinant.isSingular) {
    warnings.push({
      code: "SINGULAR_MATRIX",
      severity: "warning",
      message: "Matrix is singular (determinant is 0 because at least one diagonal entry of U is zero).",
    });
  } else if (determinant.overflowed) {
    warnings.push({
      code: "DETERMINANT_OVERFLOW",
      severity: "info",
      message: "Determinant magnitude exceeds IEEE 754 double-precision range; scientific and log10(|det|) representations are provided.",
    });
  } else if (determinant.underflowed) {
    warnings.push({
      code: "DETERMINANT_UNDERFLOW",
      severity: "info",
      message: "Determinant magnitude underflowed IEEE 754 double-precision range; scientific and log10(|det|) representations are provided.",
    });
  }

  return {
    status: "success",
    method: "no_pivoting",
    n,
    A,
    L,
    U,
    perm,
    rowExchanges: 0,
    operations,
    checkpoints,
    totalEliminationOps,
    determinant,
    warnings,
    durationMs: performance.now() - startTime,
  };
}
