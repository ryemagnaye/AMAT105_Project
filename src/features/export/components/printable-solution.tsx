"use client";

import React from "react";
import { buildPermutationMatrix } from "@/lib/math/matrix-storage";
import type { LUDecompositionResult } from "@/lib/math/lu-types";
import type { VerificationResult } from "@/lib/math/verification";
import { reconstructOperationDetail } from "@/lib/solution/history-replay";
import { formatDuration, formatNumber, type NumberDisplayFormat } from "@/lib/utils/number-formatter";

export type PrintMode = "full" | "compact" | "results" | "range";

interface PrintableSolutionProps {
  result: LUDecompositionResult | null;
  verification: VerificationResult | null;
  precision: number;
  format: NumberDisplayFormat;
  printMode: PrintMode;
  stageRange: { start: number; end: number };
}

const MAX_COLS_PER_BLOCK = 8;

function PrintMatrixBlock({
  title,
  data,
  n,
  precision,
  format,
}: {
  title: string;
  data: Float64Array;
  n: number;
  precision: number;
  format: NumberDisplayFormat;
}) {
  const blocks: Array<{ cStart: number; cEnd: number }> = [];
  for (let c = 0; c < n; c += MAX_COLS_PER_BLOCK) {
    blocks.push({ cStart: c, cEnd: Math.min(n, c + MAX_COLS_PER_BLOCK) });
  }

  return (
    <div className="print-break-avoid" style={{ marginBottom: "10pt" }}>
      <p style={{ fontWeight: 700, fontSize: "10pt", marginBottom: "4pt" }}>{title}</p>
      {blocks.map((blk, bIdx) => (
        <div key={bIdx} style={{ marginBottom: "6pt" }}>
          {blocks.length > 1 && (
            <p style={{ fontSize: "8.5pt", color: "#52525b", marginBottom: "2pt" }}>
              Columns {blk.cStart + 1}–{blk.cEnd}
            </p>
          )}
          <table className="print-matrix-table">
            <tbody>
              {Array.from({ length: n }, (_, r) => (
                <tr key={r}>
                  {Array.from({ length: blk.cEnd - blk.cStart }, (_, offset) => {
                    const c = blk.cStart + offset;
                    return <td key={c}>{formatNumber(data[r * n + c], precision, format)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

export function PrintableSolution({
  result,
  verification,
  precision,
  format,
  printMode,
  stageRange,
}: PrintableSolutionProps) {
  if (!result) return null;

  const { n, method, operations } = result;
  const fmt = (v: number) => formatNumber(v, precision, format);

  const filteredOps =
    printMode === "results"
      ? []
      : printMode === "range"
        ? operations.filter(
            (op) => op.stage + 1 >= stageRange.start && op.stage + 1 <= stageRange.end
          )
        : operations;

  // Safeguard browser print memory for extremely large matrices (e.g. 100x100 full print = 4950 tables)
  const safeOpLimit = printMode === "full" && n > 30 ? 300 : filteredOps.length;
  const opsToRender = filteredOps.slice(0, safeOpLimit);

  return (
    <div className="print-only" aria-hidden="true">
      <div style={{ borderBottom: "1.5pt solid #083C2F", paddingBottom: "8pt", marginBottom: "12pt" }}>
        <h1 style={{ fontSize: "16pt", fontWeight: 800, margin: 0, color: "#083C2F" }}>
          lu. — LU Decomposition Mathematical Solution
        </h1>
        <p style={{ fontSize: "9.5pt", color: "#3f3f46", margin: "4pt 0 0 0" }}>
          Dimension: {n} × {n} · Method:{" "}
          {method === "no_pivoting"
            ? "Forward Gaussian Elimination without Pivoting (A = LU)"
            : "Partial Pivoting (PA = LU)"}{" "}
          · Precision: {precision} ({format}) · Duration: {formatDuration(result.durationMs)}
        </p>
      </div>

      <PrintMatrixBlock title={`Given Matrix A (${n}×${n})`} data={result.A} n={n} precision={precision} format={format} />

      {printMode !== "results" && opsToRender.length > 0 && (
        <div style={{ marginTop: "10pt", marginBottom: "12pt" }}>
          <h2 style={{ fontSize: "12pt", fontWeight: 700, borderBottom: "0.75pt solid #d4d4d8", paddingBottom: "3pt" }}>
            Forward Elimination Steps ({printMode === "compact" ? "Compact" : "Full"})
          </h2>

          {opsToRender.map((op) => {
            if (op.type === "pivot_swap") {
              return (
                <div key={op.index} className="print-break-avoid" style={{ margin: "6pt 0", padding: "4pt", borderLeft: "2pt solid #166534" }}>
                  <strong>[Pivot {op.stage + 1}] Row Exchange:</strong> R{op.row1 + 1} ↔ R{op.row2 + 1} (|{fmt(op.oldPivotValue)}| → |{fmt(op.newPivotValue)}|)
                </div>
              );
            }

            const detail = printMode === "full" ? reconstructOperationDetail(result, op.index) : null;

            return (
              <div key={op.index} className="print-break-avoid" style={{ margin: "6pt 0", padding: "5pt", border: "0.5pt solid #e4e4e7" }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: "9.5pt" }}>
                  [Pivot {op.stage + 1} · Op {op.index + 1}] R{op.targetRow + 1} ← R{op.targetRow + 1} − ({fmt(op.multiplier)})R{op.pivotRow + 1}
                </p>
                <p style={{ margin: "2pt 0", fontFamily: "monospace", fontSize: "8.5pt" }}>
                  l[{op.targetRow + 1},{op.stage + 1}] = U[{op.targetRow + 1},{op.stage + 1}] / U[{op.pivotRow + 1},{op.stage + 1}] = {fmt(op.targetEntry)} / {fmt(op.pivotValue)} = {fmt(op.multiplier)}
                </p>
                {detail && detail.normalizedRow && detail.targetRowAfter && n <= 15 && (
                  <>
                    <p style={{ margin: "2pt 0", fontFamily: "monospace", fontSize: "8.5pt" }}>
                      Normalized Row = [{Array.from(detail.normalizedRow).map(fmt).join(", ")}]
                    </p>
                    <p style={{ margin: "2pt 0", fontFamily: "monospace", fontSize: "8.5pt" }}>
                      Updated R{op.targetRow + 1} = [{Array.from(detail.targetRowAfter).map(fmt).join(", ")}]
                    </p>
                  </>
                )}
              </div>
            );
          })}

          {filteredOps.length > opsToRender.length && (
            <p style={{ fontSize: "9pt", color: "#b45309", marginTop: "6pt" }}>
              Note: Showing first {opsToRender.length} of {filteredOps.length} operations to prevent browser print memory overflow. Use TXT/JSON Export for the complete {filteredOps.length}-operation log, or use Selected Pivot Range printing.
            </p>
          )}
        </div>
      )}

      <div className="print-break-avoid" style={{ marginTop: "12pt" }}>
        <h2 style={{ fontSize: "12pt", fontWeight: 700, borderBottom: "0.75pt solid #d4d4d8", paddingBottom: "3pt" }}>
          Final Decomposition Results
        </h2>
        <PrintMatrixBlock title="Lower Triangular Matrix L" data={result.L} n={n} precision={precision} format={format} />
        <PrintMatrixBlock title="Upper Triangular Matrix U" data={result.U} n={n} precision={precision} format={format} />
        {method === "partial_pivoting" && (
          <PrintMatrixBlock
            title={`Permutation Matrix P (Row Exchanges: ${result.rowExchanges})`}
            data={buildPermutationMatrix(result.perm).data}
            n={n}
            precision={precision}
            format={format}
          />
        )}
      </div>

      {result.determinant && (
        <div className="print-break-avoid" style={{ marginTop: "10pt" }}>
          <h3 style={{ fontSize: "10.5pt", fontWeight: 700 }}>Determinant Evaluation</h3>
          <p style={{ fontFamily: "monospace", fontSize: "9.5pt" }}>
            det(A) ={" "}
            {result.determinant.overflowed || result.determinant.underflowed
              ? `${result.determinant.scientific?.mantissa.toFixed(6)} × 10^${result.determinant.scientific?.exponent} (log10|det| = ${result.determinant.log10Abs.toFixed(4)})`
              : fmt(result.determinant.value)}
          </p>
        </div>
      )}

      {verification && (
        <div className="print-break-avoid" style={{ marginTop: "10pt" }}>
          <h3 style={{ fontSize: "10.5pt", fontWeight: 700 }}>Matrix Verification</h3>
          <p style={{ fontSize: "9.5pt" }}>
            Status: <strong>{verification.verified ? "VERIFIED" : "FAILED"}</strong> · Max Absolute Residual:{" "}
            {verification.maxAbsResidual.toExponential(4)} · Relative Residual:{" "}
            {verification.relativeResidual.toExponential(4)} · Tolerance:{" "}
            {verification.tolerance.toExponential(4)}
          </p>
        </div>
      )}
    </div>
  );
}
