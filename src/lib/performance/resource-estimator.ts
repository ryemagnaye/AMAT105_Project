export interface ResourceEstimate {
  n: number;
  entries: number;
  eliminationOps: number;
  estimatedMemoryMB: number;
  recommendedDetailLevel: "full" | "compact" | "summary";
  isLargeMatrix: boolean;
  isVeryLargeMatrix: boolean;
  warnings: string[];
}

export function estimateMatrixResources(n: number): ResourceEstimate {
  const entries = n * n;
  const eliminationOps = Math.floor((n * (n - 1)) / 2);
  // 4 Float64 matrices (A, L, U, expected/reconstructed) + operation history (~64 bytes/op) + checkpoints
  const matrixBytes = entries * 8 * 5;
  const opBytes = eliminationOps * 64;
  const estimatedMemoryMB = Math.round(((matrixBytes + opBytes) / (1024 * 1024)) * 10) / 10;

  let recommendedDetailLevel: "full" | "compact" | "summary" = "full";
  if (n > 20) recommendedDetailLevel = "compact";
  if (n > 80) recommendedDetailLevel = "summary";

  const warnings: string[] = [];
  if (n >= 100 && n < 300) {
    warnings.push(
      `${n}×${n} involves ${eliminationOps.toLocaleString()} elimination operations. Computation runs in a background Web Worker; Compact or Summary view is recommended for smooth browsing.`
    );
  } else if (n >= 300) {
    warnings.push(
      `${n}×${n} (${entries.toLocaleString()} entries, ${eliminationOps.toLocaleString()} operations, ~${estimatedMemoryMB} MB) is a heavy browser workload. Full step-by-step printing may exceed browser PDF limits; use TXT/JSON export or selected-stage printing.`
    );
  }

  return {
    n,
    entries,
    eliminationOps,
    estimatedMemoryMB,
    recommendedDetailLevel,
    isLargeMatrix: n >= 25,
    isVeryLargeMatrix: n >= 150,
    warnings,
  };
}
