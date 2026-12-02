import { buildPermutationMatrix } from "../math/matrix-storage";
import type { LUDecompositionResult } from "../math/lu-types";
import type { VerificationResult } from "../math/verification";
import { reconstructOperationDetail } from "../solution/history-replay";
import { formatDuration, formatNumber, type NumberDisplayFormat } from "../utils/number-formatter";

export function formatMatrixAsText(
  data: Float64Array,
  n: number,
  precision: number,
  format: NumberDisplayFormat
): string {
  const lines: string[] = [];
  for (let r = 0; r < n; r++) {
    const row: string[] = [];
    for (let c = 0; c < n; c++) {
      row.push(formatNumber(data[r * n + c], precision, format));
    }
    lines.push(`[ ${row.join("  ")} ]`);
  }
  return lines.join("\n");
}

export function formatMatrixAsCSV(
  data: Float64Array,
  n: number,
  precision: number,
  format: NumberDisplayFormat
): string {
  const lines: string[] = [];
  for (let r = 0; r < n; r++) {
    const row: string[] = [];
    for (let c = 0; c < n; c++) {
      row.push(formatNumber(data[r * n + c], precision, format));
    }
    lines.push(row.join(","));
  }
  return lines.join("\n");
}

export function formatMatrixAsLatex(
  data: Float64Array,
  n: number,
  precision: number,
  format: NumberDisplayFormat
): string {
  const rows: string[] = [];
  for (let r = 0; r < n; r++) {
    const cols: string[] = [];
    for (let c = 0; c < n; c++) {
      cols.push(formatNumber(data[r * n + c], precision, format));
    }
    rows.push("  " + cols.join(" & "));
  }
  return `\\begin{bmatrix}\n${rows.join(" \\\\\n")}\n\\end{bmatrix}`;
}

export function formatMatrixAsPython(
  name: string,
  data: Float64Array,
  n: number,
  precision: number,
  format: NumberDisplayFormat
): string {
  const rows: string[] = [];
  for (let r = 0; r < n; r++) {
    const cols: string[] = [];
    for (let c = 0; c < n; c++) {
      cols.push(formatNumber(data[r * n + c], precision, format));
    }
    rows.push(`  [${cols.join(", ")}]`);
  }
  return `${name} = np.array([\n${rows.join(",\n")}\n], dtype=float)`;
}

export function formatMatrixAsR(
  name: string,
  data: Float64Array,
  n: number,
  precision: number,
  format: NumberDisplayFormat
): string {
  const vals: string[] = [];
  for (let i = 0; i < data.length; i++) {
    vals.push(formatNumber(data[i], precision, format));
  }
  return `${name} <- matrix(c(${vals.join(", ")}), nrow = ${n}, ncol = ${n}, byrow = TRUE)`;
}

export function formatMatrixAsMatlab(
  name: string,
  data: Float64Array,
  n: number,
  precision: number,
  format: NumberDisplayFormat
): string {
  const rows: string[] = [];
  for (let r = 0; r < n; r++) {
    const cols: string[] = [];
    for (let c = 0; c < n; c++) {
      cols.push(formatNumber(data[r * n + c], precision, format));
    }
    rows.push(cols.join(" "));
  }
  return `${name} = [${rows.join("; ")}];`;
}

export function generateFullSolutionText(
  result: LUDecompositionResult,
  verification: VerificationResult | null,
  precision: number,
  format: NumberDisplayFormat,
  options: { includeIntermediateMatrices?: boolean; maxOps?: number } = {}
): string {
  const { n, method } = result;
  const includeMatrices = options.includeIntermediateMatrices ?? n <= 12;
  const methodLabel =
    method === "cmsc150"
      ? "CMSC 150 — Forward Gaussian Elimination without Pivoting (A = LU)"
      : "Partial Pivoting (PA = LU)";

  const lines: string[] = [
    "======================================================================",
    "lu. — LU DECOMPOSITION COMPLETE MATHEMATICAL SOLUTION",
    "======================================================================",
    `Dimension: ${n} × ${n}`,
    `Method: ${methodLabel}`,
    `Display Precision: ${precision} (${format})`,
    `Status: ${result.status.toUpperCase()}`,
    `Computation Time: ${formatDuration(result.durationMs)}`,
    "",
    "--- STEP 1: GIVEN MATRIX A ---",
    formatMatrixAsText(result.A, n, precision, format),
    "",
    "--- STEP 2: INITIALIZATION ---",
    "L = I (unit lower triangular), U = A",
    "",
  ];

  const ops = result.operations;
  const limit = options.maxOps ? Math.min(ops.length, options.maxOps) : ops.length;

  for (let idx = 0; idx < limit; idx++) {
    const op = ops[idx];
    if (op.type === "pivot_swap") {
      lines.push(
        `[Stage ${op.stage + 1}] Row Exchange: R${op.row1 + 1} <-> R${op.row2 + 1} ` +
          `(pivot |${formatNumber(op.oldPivotValue, precision, format)}| -> |${formatNumber(op.newPivotValue, precision, format)}|)`
      );
      continue;
    }

    const detail = reconstructOperationDetail(result, idx);
    lines.push(
      `[Stage ${op.stage + 1}] Eliminate U[${op.targetRow + 1}, ${op.stage + 1}] using pivot U[${op.pivotRow + 1}, ${op.stage + 1}] = ${formatNumber(op.pivotValue, precision, format)}`
    );
    lines.push(
      `  l[${op.targetRow + 1},${op.stage + 1}] = U[${op.targetRow + 1},${op.stage + 1}] / U[${op.pivotRow + 1},${op.stage + 1}] = ${formatNumber(op.targetEntry, precision, format)} / ${formatNumber(op.pivotValue, precision, format)} = ${formatNumber(op.multiplier, precision, format)}`
    );

    if (n <= 25 && detail.normalizedRow && detail.pivotRowValues && detail.targetRowBefore && detail.targetRowAfter) {
      const normStr = Array.from(detail.normalizedRow)
        .map((v) => formatNumber(v, precision, format))
        .join(", ");
      const afterStr = Array.from(detail.targetRowAfter)
        .map((v) => formatNumber(v, precision, format))
        .join(", ");
      lines.push(`  Normalized Row = ${formatNumber(op.multiplier, precision, format)} × R${op.pivotRow + 1} = [${normStr}]`);
      lines.push(`  R${op.targetRow + 1} <- R${op.targetRow + 1} - Normalized Row = [${afterStr}]`);
    }

    lines.push(`  L[${op.targetRow + 1},${op.stage + 1}] = ${formatNumber(op.multiplier, precision, format)}`);

    if (includeMatrices) {
      lines.push("  Updated U:");
      lines.push(formatMatrixAsText(detail.UAfter, n, precision, format));
    }
    lines.push("");
  }

  if (limit < ops.length) {
    lines.push(`... (${ops.length - limit} additional operations omitted in preview) ...`);
    lines.push("");
  }

  lines.push("--- FINAL MATRICES ---");
  lines.push("Lower Triangular Matrix L:");
  lines.push(formatMatrixAsText(result.L, n, precision, format));
  lines.push("");
  lines.push("Upper Triangular Matrix U:");
  lines.push(formatMatrixAsText(result.U, n, precision, format));

  if (method === "partial_pivoting") {
    const P = buildPermutationMatrix(result.perm);
    lines.push("");
    lines.push(`Permutation Matrix P (Row Exchanges: ${result.rowExchanges}):`);
    lines.push(formatMatrixAsText(P.data, n, precision, format));
  }

  if (result.determinant) {
    const det = result.determinant;
    lines.push("");
    lines.push("--- DETERMINANT EVALUATION ---");
    lines.push(
      method === "partial_pivoting"
        ? `det(A) = (-1)^${det.rowExchanges} × product(diag(U))`
        : "det(A) = det(L) × det(U) = 1 × product(diag(U))"
    );
    if (det.overflowed || det.underflowed) {
      lines.push(
        `det(A) ≈ ${det.scientific ? `${det.scientific.mantissa.toFixed(6)} × 10^${det.scientific.exponent}` : det.value}`
      );
      lines.push(`log10(|det(A)|) = ${det.log10Abs.toFixed(6)}`);
    } else {
      lines.push(`det(A) = ${formatNumber(det.value, precision, format)}`);
    }
  }

  if (verification) {
    lines.push("");
    lines.push("--- MATRIX VERIFICATION ---");
    lines.push(`Status: ${verification.verified ? "VERIFIED" : "FAILED"}`);
    lines.push(`Max Absolute Residual: ${verification.maxAbsResidual.toExponential(4)}`);
    lines.push(`Relative Residual: ${verification.relativeResidual.toExponential(4)}`);
    lines.push(`Tolerance: ${verification.tolerance.toExponential(4)}`);
  }

  return lines.join("\n");
}

export function generateJSONExport(
  result: LUDecompositionResult,
  verification: VerificationResult | null
): string {
  const to2D = (arr: Float64Array, n: number) => {
    const out: number[][] = [];
    for (let r = 0; r < n; r++) {
      out.push(Array.from(arr.subarray(r * n, (r + 1) * n)));
    }
    return out;
  };

  const payload = {
    generator: "lu. — Interactive LU Decomposition Calculator",
    dimension: result.n,
    method: result.method,
    status: result.status,
    durationMs: result.durationMs,
    rowExchanges: result.rowExchanges,
    A: to2D(result.A, result.n),
    L: to2D(result.L, result.n),
    U: to2D(result.U, result.n),
    perm: Array.from(result.perm),
    determinant: result.determinant
      ? {
          value: result.determinant.value,
          sign: result.determinant.sign,
          log10Abs: result.determinant.log10Abs,
          scientific: result.determinant.scientific,
          isSingular: result.determinant.isSingular,
        }
      : null,
    verification: verification
      ? {
          verified: verification.verified,
          maxAbsResidual: verification.maxAbsResidual,
          relativeResidual: verification.relativeResidual,
          tolerance: verification.tolerance,
        }
      : null,
    warnings: result.warnings,
    operationsCount: result.operations.length,
    operations: result.operations,
  };

  return JSON.stringify(payload, null, 2);
}
