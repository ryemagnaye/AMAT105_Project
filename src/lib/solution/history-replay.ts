import { createIdentityMatrix, swapMatrixRows } from "../math/matrix-storage";
import type {
  EliminateOperation,
  LUDecompositionResult,
  LUOperation,
  MatrixCheckpoint,
} from "../math/lu-types";

export interface ReconstructedOperationDetail {
  readonly operation: LUOperation;
  readonly LBefore: Float64Array;
  readonly UBefore: Float64Array;
  readonly LAfter: Float64Array;
  readonly UAfter: Float64Array;
  readonly pivotRowValues?: Float64Array;
  readonly targetRowBefore?: Float64Array;
  readonly normalizedRow?: Float64Array;
  readonly targetRowAfter?: Float64Array;
}

function findNearestCheckpoint(
  checkpoints: readonly MatrixCheckpoint[],
  targetOpIndex: number
): MatrixCheckpoint | null {
  let best: MatrixCheckpoint | null = null;
  for (let i = 0; i < checkpoints.length; i++) {
    const cp = checkpoints[i];
    if (cp.afterOperationIndex <= targetOpIndex) {
      best = cp;
    } else {
      break;
    }
  }
  return best;
}

function applyOperationInPlace(
  L: Float64Array,
  U: Float64Array,
  perm: Int32Array,
  n: number,
  op: LUOperation
): void {
  if (op.type === "pivot_swap") {
    swapMatrixRows({ n, data: U }, op.row1, op.row2, n);
    if (op.stage > 0) {
      swapMatrixRows({ n, data: L }, op.row1, op.row2, op.stage);
    }
    const tmp = perm[op.row1];
    perm[op.row1] = perm[op.row2];
    perm[op.row2] = tmp;
    return;
  }

  const { pivotRow, targetRow, multiplier } = op;
  const pOff = pivotRow * n;
  const tOff = targetRow * n;

  L[tOff + pivotRow] = multiplier;
  U[tOff + pivotRow] = 0;

  if (multiplier !== 0) {
    for (let k = pivotRow + 1; k < n; k++) {
      U[tOff + k] = U[tOff + k] - multiplier * U[pOff + k];
    }
  }
}

/**
 * Reconstructs the exact matrix state (L, U, perm) immediately after `targetOpIndex`,
 * or at initial state if `targetOpIndex < 0`.
 */
export function reconstructStateAfterOperation(
  result: LUDecompositionResult,
  targetOpIndex: number
): { L: Float64Array; U: Float64Array; perm: Int32Array } {
  const { n, A, operations, checkpoints } = result;
  const cp = findNearestCheckpoint(checkpoints, targetOpIndex);

  let L: Float64Array;
  let U: Float64Array;
  let perm: Int32Array;
  let startIndex: number;

  if (cp) {
    L = new Float64Array(cp.L);
    U = new Float64Array(cp.U);
    perm = new Int32Array(cp.perm);
    startIndex = cp.afterOperationIndex + 1;
  } else {
    L = createIdentityMatrix(n).data;
    U = new Float64Array(A);
    perm = new Int32Array(n);
    for (let i = 0; i < n; i++) perm[i] = i;
    startIndex = 0;
  }

  const end = Math.min(targetOpIndex, operations.length - 1);
  for (let idx = startIndex; idx <= end; idx++) {
    applyOperationInPlace(L, U, perm, n, operations[idx]);
  }

  return { L, U, perm };
}

/**
 * Reconstructs full mathematical detail for a single operation (including
 * pivot row, target row before, normalized row = multiplier × pivot row,
 * target row after, and L/U before & after).
 */
export function reconstructOperationDetail(
  result: LUDecompositionResult,
  opIndex: number
): ReconstructedOperationDetail {
  const { n, operations } = result;
  const op = operations[opIndex];
  const before = reconstructStateAfterOperation(result, opIndex - 1);

  const LAfter = new Float64Array(before.L);
  const UAfter = new Float64Array(before.U);
  const permAfter = new Int32Array(before.perm);
  applyOperationInPlace(LAfter, UAfter, permAfter, n, op);

  if (op.type === "pivot_swap") {
    return {
      operation: op,
      LBefore: before.L,
      UBefore: before.U,
      LAfter,
      UAfter,
    };
  }

  const elim: EliminateOperation = op;
  const pivotRowValues = new Float64Array(n);
  const targetRowBefore = new Float64Array(n);
  const normalizedRow = new Float64Array(n);
  const targetRowAfter = new Float64Array(n);

  const pOff = elim.pivotRow * n;
  const tOff = elim.targetRow * n;

  for (let k = 0; k < n; k++) {
    const pVal = before.U[pOff + k];
    const tBefore = before.U[tOff + k];
    pivotRowValues[k] = pVal;
    targetRowBefore[k] = tBefore;
    normalizedRow[k] = elim.multiplier * pVal;
    targetRowAfter[k] = UAfter[tOff + k];
  }

  return {
    operation: op,
    LBefore: before.L,
    UBefore: before.U,
    LAfter,
    UAfter,
    pivotRowValues,
    targetRowBefore,
    normalizedRow,
    targetRowAfter,
  };
}
