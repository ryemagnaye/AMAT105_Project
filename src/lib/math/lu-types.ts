import type { DeterminantResult } from "./determinant";
import type { NumericalWarning } from "./numerical-safety";

export type DecompositionMethod = "no_pivoting" | "partial_pivoting";

export interface PivotSwapOperation {
  readonly type: "pivot_swap";
  readonly index: number;
  readonly stage: number; // 0-based pivot column
  readonly row1: number; // 0-based
  readonly row2: number; // 0-based
  readonly pivotCol: number; // 0-based
  readonly oldPivotValue: number;
  readonly newPivotValue: number;
}

export interface EliminateOperation {
  readonly type: "eliminate";
  readonly index: number;
  readonly stage: number; // 0-based pivot column i
  readonly pivotRow: number; // 0-based i
  readonly targetRow: number; // 0-based j
  readonly pivotValue: number;
  readonly targetEntry: number;
  readonly multiplier: number;
  readonly isZeroMultiplier: boolean;
}

export type LUOperation = PivotSwapOperation | EliminateOperation;

export interface MatrixCheckpoint {
  readonly afterStage: number; // -1 means initial state (before stage 0)
  readonly afterOperationIndex: number;
  readonly L: Float64Array;
  readonly U: Float64Array;
  readonly perm: Int32Array;
}

export interface LUDecompositionOptions {
  /** Whether to record detailed operation history (default: true). */
  recordHistory?: boolean;
  /** Whether to store periodic checkpoints for fast intermediate matrix reconstruction. */
  recordCheckpoints?: boolean;
  /** Progress callback (0 to 100) and stage info. */
  onProgress?: (progress: { stage: number; totalStages: number; percent: number }) => void;
  /** Cancellation check; if it returns true, decomposition aborts cleanly. */
  shouldCancel?: () => boolean;
}

export interface LUDecompositionResult {
  readonly status: "success" | "zero_pivot" | "cancelled" | "error";
  readonly method: DecompositionMethod;
  readonly n: number;
  readonly A: Float64Array;
  readonly L: Float64Array;
  readonly U: Float64Array;
  readonly perm: Int32Array;
  readonly rowExchanges: number;
  readonly operations: LUOperation[];
  readonly checkpoints: MatrixCheckpoint[];
  readonly totalEliminationOps: number;
  readonly stoppedAt?: {
    readonly stage: number; // 0-based
    readonly pivotRow: number; // 0-based
    readonly pivotCol: number; // 0-based
  };
  readonly determinant: DeterminantResult | null;
  readonly warnings: NumericalWarning[];
  readonly durationMs: number;
  readonly errorMessage?: string;
}
