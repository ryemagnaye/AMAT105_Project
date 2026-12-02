import { computeDeterminantFromU } from "./determinant";
import { createIdentityMatrix, maxAbsValue, swapMatrixRows } from "./matrix-storage";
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
  return 0;
}

/**
 * LU Decomposition with Partial Pivoting: PA = LU.
 * Selects the largest |U[r, i]| for r >= i as pivot, swapping rows in U, P, and
 * previously computed columns 0..i-1 of L.
 */
export function decomposePartialPivoting(
  inputA: Float64Array,
  n: number,
  options: LUDecompositionOptions = {}
): LUDecompositionResult {
  const startTime = performance.now();
  const validation = validateSquareMatrixData(inputA, n);
  if (!validation.valid) {
    return {
      status: "error",
      method: "partial_pivoting",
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
  const LMatrix = createIdentityMatrix(n);
  const UMatrix = { n, data: new Float64Array(inputA) };
  const L = LMatrix.data;
  const U = UMatrix.data;
  const perm = new Int32Array(n);
  for (let i = 0; i < n; i++) perm[i] = i;

  const operations: LUOperation[] = [];
  const checkpoints: MatrixCheckpoint[] = [];
  const warnings: NumericalWarning[] = [];
  const scaleA = maxAbsValue(A);
  let rowExchanges = 0;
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
        method: "partial_pivoting",
        n,
        A,
        L,
        U,
        perm,
        rowExchanges,
        operations,
        checkpoints,
        totalEliminationOps,
        determinant: null,
        warnings,
        durationMs: performance.now() - startTime,
      };
    }

    // Find row with maximum absolute value in column i from i..n-1
    let maxRow = i;
    let maxAbs = Math.abs(U[i * n + i]);
    for (let r = i + 1; r < n; r++) {
      const candidateAbs = Math.abs(U[r * n + i]);
      if (candidateAbs > maxAbs) {
        maxAbs = candidateAbs;
        maxRow = r;
      }
    }

    if (maxRow !== i) {
      const oldPivotValue = U[i * n + i];
      const newPivotValue = U[maxRow * n + i];

      swapMatrixRows(UMatrix, i, maxRow, n);
      if (i > 0) {
        swapMatrixRows(LMatrix, i, maxRow, i);
      }
      const tmpPerm = perm[i];
      perm[i] = perm[maxRow];
      perm[maxRow] = tmpPerm;
      rowExchanges++;

      if (recordHistory) {
        operations.push({
          type: "pivot_swap",
          index: operations.length,
          stage: i,
          row1: i,
          row2: maxRow,
          pivotCol: i,
          oldPivotValue,
          newPivotValue,
        });
      }
    }

    const pivot = U[i * n + i];

    if (isExactZero(pivot)) {
      // All remaining entries in column i are 0; matrix is singular, but PA = LU still proceeds
      warnings.push({
        code: "SINGULAR_MATRIX",
        severity: "warning",
        message: `All candidate pivots in column ${i + 1} are zero. Matrix is singular; continuing with zero multipliers for this column.`,
        stage: i,
        row: i,
        col: i,
      });

      for (let j = i + 1; j < n; j++) {
        L[j * n + i] = 0;
        if (recordHistory) {
          operations.push({
            type: "eliminate",
            index: operations.length,
            stage: i,
            pivotRow: i,
            targetRow: j,
            pivotValue: 0,
            targetEntry: 0,
            multiplier: 0,
            isZeroMultiplier: true,
          });
        }
        totalEliminationOps++;
      }
    } else {
      if (isNearZeroPivot(pivot, scaleA)) {
        warnings.push({
          code: "NEAR_ZERO_PIVOT",
          severity: "warning",
          message: `Near-zero pivot (${pivot.toExponential(3)}) at U[${i + 1}, ${i + 1}] even after partial pivoting. Matrix may be ill-conditioned.`,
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

  const determinant = computeDeterminantFromU(U, n, rowExchanges);
  if (determinant.isSingular && !warnings.some((w) => w.code === "SINGULAR_MATRIX")) {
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
    method: "partial_pivoting",
    n,
    A,
    L,
    U,
    perm,
    rowExchanges,
    operations,
    checkpoints,
    totalEliminationOps,
    determinant,
    warnings,
    durationMs: performance.now() - startTime,
  };
}
