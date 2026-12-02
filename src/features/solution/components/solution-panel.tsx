"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Layers,
} from "lucide-react";
import type { LUDecompositionResult } from "@/lib/math/lu-types";
import type { VerificationResult } from "@/lib/math/verification";
import { reconstructOperationDetail } from "@/lib/solution/history-replay";
import { formatNumber, type NumberDisplayFormat } from "@/lib/utils/number-formatter";
import { KatexMath } from "@/components/shared/katex-math";
import { MatrixDisplay } from "@/features/matrix/components/matrix-display";
import { createIdentityMatrix } from "@/lib/math/matrix-storage";
import { cn } from "@/lib/utils/cn";

export type SolutionDetailLevel = "full" | "compact" | "summary";

interface SolutionPanelProps {
  result: LUDecompositionResult;
  verification: VerificationResult | null;
  precision: number;
  format: NumberDisplayFormat;
  detailLevel: SolutionDetailLevel;
  onDetailLevelChange: (level: SolutionDetailLevel) => void;
}

const OPS_PER_PAGE = 15;

export function SolutionPanel({
  result,
  verification,
  precision,
  format,
  detailLevel,
  onDetailLevelChange,
}: SolutionPanelProps) {
  const { n, method, operations } = result;
  const [page, setPage] = useState(0);
  const [expandedOps, setExpandedOps] = useState<Record<number, boolean>>({});
  const [jumpStage, setJumpStage] = useState("1");

  const totalPages = Math.max(1, Math.ceil(operations.length / OPS_PER_PAGE));
  const clampedPage = Math.min(page, totalPages - 1);
  const pageStart = clampedPage * OPS_PER_PAGE;
  const pageEnd = Math.min(operations.length, pageStart + OPS_PER_PAGE);
  const visibleOps = operations.slice(pageStart, pageEnd);

  const initialL = useMemo(() => (n <= 15 ? createIdentityMatrix(n).data : null), [n]);

  const toggleOp = (opIndex: number) => {
    setExpandedOps((prev) => ({ ...prev, [opIndex]: !prev[opIndex] }));
  };

  const expandAllVisible = () => {
    const next: Record<number, boolean> = { ...expandedOps };
    for (let i = pageStart; i < pageEnd; i++) next[i] = true;
    setExpandedOps(next);
  };

  const collapseAllVisible = () => {
    setExpandedOps({});
  };

  const handleJumpToStage = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStage = Math.max(1, Math.min(Math.max(1, n - 1), parseInt(jumpStage, 10) || 1)) - 1;
    const opIdx = operations.findIndex((op) => op.stage >= targetStage);
    if (opIdx >= 0) {
      setPage(Math.floor(opIdx / OPS_PER_PAGE));
    }
  };

  const fmt = (v: number) => formatNumber(v, precision, format);

  const renderRowVector = (arr: Float64Array) => {
    const limit = Math.min(arr.length, 10);
    const items = Array.from(arr.subarray(0, limit)).map(fmt);
    if (arr.length > limit) items.push("...");
    return `[${items.join(", ")}]`;
  };

  return (
    <section
      id="solution"
      className="no-print mt-10 scroll-mt-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
    >
      {/* Header & Mode Switcher */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Step-by-Step Mathematical Solution
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {method === "no_pivoting"
              ? "Forward Gaussian Elimination without Pivoting (A = LU)"
              : "LU Decomposition with Partial Pivoting (PA = LU)"}{" "}
            · {operations.length.toLocaleString()} recorded operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[var(--bg-page)] p-1 border border-[var(--border-subtle)]">
          {(["full", "compact", "summary"] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => onDetailLevelChange(lvl)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                detailLevel === lvl
                  ? "bg-[var(--brand-forest)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Mode */}
      {detailLevel === "summary" && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <p className="text-xs font-medium text-[var(--text-secondary)]">Elimination Operations</p>
              <p className="mt-1 font-mono text-xl font-bold text-[var(--brand-forest)]">
                {result.totalEliminationOps.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <p className="text-xs font-medium text-[var(--text-secondary)]">Row Exchanges</p>
              <p className="mt-1 font-mono text-xl font-bold text-[var(--brand-forest)]">
                {result.rowExchanges.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <p className="text-xs font-medium text-[var(--text-secondary)]">Determinant det(A)</p>
              <p className="mt-1 font-mono text-xl font-bold text-[var(--brand-forest)]">
                {result.determinant
                  ? result.determinant.overflowed || result.determinant.underflowed
                    ? `${result.determinant.scientific?.mantissa.toFixed(4)} × 10^${result.determinant.scientific?.exponent}`
                    : fmt(result.determinant.value)
                  : "Stopped (Zero Pivot)"}
              </p>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Switch to <strong>Compact</strong> or <strong>Full</strong> mode above to inspect every elimination multiplier, normalized row, and intermediate matrix state.
          </p>
        </div>
      )}

      {/* Full / Compact Mode */}
      {detailLevel !== "summary" && (
        <div className="mt-6 space-y-6">
          {/* Step 1 & Step 2 */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                Step 1 · Given Matrix A ({n}×{n})
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Precision: {precision} · Format: {format}
              </p>
              <div className="mt-3">
                <MatrixDisplay label="Given Matrix A" data={result.A} n={n} precision={precision} format={format} />
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                Step 2 · Initialization (L = I, U = A)
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                L stores elimination multipliers below a unit diagonal; U starts as a copy of A and is transformed into an upper triangular matrix.
              </p>
              {initialL ? (
                <div className="mt-3">
                  <MatrixDisplay
                    label="Initial L"
                    data={initialL}
                    n={n}
                    precision={precision}
                    format={format}
                    highlightMode="lower"
                  />
                </div>
              ) : (
                <p className="mt-3 font-mono text-xs text-[var(--text-secondary)]">
                  L₀ = I_{n}, U₀ = A ({n}×{n} matrices initialized)
                </p>
              )}
            </div>
          </div>

          {/* Navigation Toolbar */}
          {operations.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Layers className="h-4 w-4 text-[var(--brand-emerald)]" aria-hidden="true" />
                <span>
                  Showing operations {(pageStart + 1).toLocaleString()}–{pageEnd.toLocaleString()} of{" "}
                  {operations.length.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <form onSubmit={handleJumpToStage} className="flex items-center gap-1.5">
                  <label htmlFor="jump-pivot-stage" className="text-xs text-[var(--text-secondary)]">
                    Pivot Col:
                  </label>
                  <input
                    id="jump-pivot-stage"
                    type="number"
                    min={1}
                    max={Math.max(1, n - 1)}
                    value={jumpStage}
                    onChange={(e) => setJumpStage(e.target.value)}
                    className="h-7 w-14 rounded border border-[var(--border-subtle)] bg-white px-1.5 font-mono text-xs"
                  />
                  <button
                    type="submit"
                    className="h-7 rounded bg-[var(--brand-forest)] px-2 text-xs font-semibold text-white"
                  >
                    Jump
                  </button>
                </form>

                {detailLevel === "compact" && (
                  <>
                    <button
                      type="button"
                      onClick={expandAllVisible}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[var(--border-subtle)] bg-white px-2 text-xs font-medium hover:border-[var(--brand-forest)]"
                    >
                      <ChevronsDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Expand Page
                    </button>
                    <button
                      type="button"
                      onClick={collapseAllVisible}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[var(--border-subtle)] bg-white px-2 text-xs font-medium hover:border-[var(--brand-forest)]"
                    >
                      <ChevronsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      Collapse
                    </button>
                  </>
                )}

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={clampedPage === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      aria-label="Previous solution page"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-white disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="px-1.5 font-mono text-xs text-[var(--text-secondary)]">
                      {clampedPage + 1}/{totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={clampedPage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      aria-label="Next solution page"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-white disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Elimination Operations List */}
          <div className="space-y-3">
            {visibleOps.map((op) => {
              const isExpanded = detailLevel === "full" || !!expandedOps[op.index];
              const detail = isExpanded ? reconstructOperationDetail(result, op.index) : null;

              if (op.type === "pivot_swap") {
                return (
                  <div
                    key={op.index}
                    className="rounded-lg border border-[var(--brand-emerald)]/30 bg-[var(--brand-soft-lime)]/30 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--brand-forest)] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                          Pivot {op.stage + 1} · Row Swap
                        </span>
                        <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                          R{op.row1 + 1} ↔ R{op.row2 + 1}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[var(--text-secondary)]">
                        |{fmt(op.oldPivotValue)}| → |{fmt(op.newPivotValue)}|
                      </span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={op.index}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded bg-[var(--bg-surface-muted)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--brand-forest)]">
                        Pivot {op.stage + 1} · Op {op.index + 1}
                      </span>
                      <span className="font-mono text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                        R{op.targetRow + 1} ← R{op.targetRow + 1} − ({fmt(op.multiplier)})R{op.pivotRow + 1}
                      </span>
                      <span className="font-mono text-xs text-[var(--text-secondary)]">
                        l<sub>{op.targetRow + 1},{op.stage + 1}</sub> = {fmt(op.multiplier)}
                      </span>
                    </div>

                    {detailLevel === "compact" && (
                      <button
                        type="button"
                        onClick={() => toggleOp(op.index)}
                        className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--brand-forest)] hover:bg-[var(--bg-page)]"
                      >
                        {isExpanded ? (
                          <>
                            Hide <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        ) : (
                          <>
                            Details <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {isExpanded && detail && (
                    <div className="space-y-3 border-t border-[var(--border-subtle)] bg-[var(--bg-page)]/60 px-4 py-4 text-xs sm:text-sm">
                      {/* Multiplier */}
                      <div>
                        <p className="font-semibold text-[var(--brand-forest)]">
                          Multiplier Calculation
                        </p>
                        <div className="mt-1 overflow-x-auto">
                          <KatexMath
                            math={`l_{${op.targetRow + 1},${op.stage + 1}} = \\frac{U_{${op.targetRow + 1},${op.stage + 1}}}{U_{${op.pivotRow + 1},${op.stage + 1}}} = \\frac{${fmt(op.targetEntry)}}{${fmt(op.pivotValue)}} = ${fmt(op.multiplier)}`}
                          />
                        </div>
                      </div>

                      {/* Normalized Row & Subtraction */}
                      {detail.pivotRowValues && detail.normalizedRow && detail.targetRowBefore && detail.targetRowAfter && (
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="rounded border border-[var(--border-subtle)] bg-white p-3">
                            <p className="font-semibold text-[var(--brand-forest)]">
                              Normalized Row = Multiplier × Pivot Row
                            </p>
                            <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                              = {fmt(op.multiplier)} × {renderRowVector(detail.pivotRowValues)}
                            </p>
                            <p className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                              = {renderRowVector(detail.normalizedRow)}
                            </p>
                          </div>

                          <div className="rounded border border-[var(--border-subtle)] bg-white p-3">
                            <p className="font-semibold text-[var(--brand-forest)]">
                              Forward Elimination: R<sub>{op.targetRow + 1}</sub> ← R<sub>{op.targetRow + 1}</sub> − Normalized Row
                            </p>
                            <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                              = {renderRowVector(detail.targetRowBefore)} − {renderRowVector(detail.normalizedRow)}
                            </p>
                            <p className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                              = {renderRowVector(detail.targetRowAfter)}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Intermediate L and U (shown directly for n <= 8, or on-demand) */}
                      {n <= 8 && (
                        <div className="grid gap-4 pt-1 lg:grid-cols-2">
                          <div>
                            <p className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">
                              Updated L (stored L[{op.targetRow + 1},{op.stage + 1}] = {fmt(op.multiplier)})
                            </p>
                            <MatrixDisplay
                              label={`Intermediate L after op ${op.index + 1}`}
                              data={detail.LAfter}
                              n={n}
                              precision={precision}
                              format={format}
                              highlightMode="lower"
                              highlightCell={{ row: op.targetRow, col: op.stage }}
                            />
                          </div>
                          <div>
                            <p className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">
                              Updated U
                            </p>
                            <MatrixDisplay
                              label={`Intermediate U after op ${op.index + 1}`}
                              data={detail.UAfter}
                              n={n}
                              precision={precision}
                              format={format}
                              highlightMode="upper"
                              highlightCell={{ row: op.pivotRow, col: op.stage }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Step 13 & 14: Determinant & Verification Summary in Solution */}
          {result.determinant && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                Determinant Evaluation
              </h3>
              <div className="overflow-x-auto">
                <KatexMath
                  math={
                    method === "partial_pivoting"
                      ? `\\det(A) = (-1)^{${result.rowExchanges}} \\prod_{i=1}^{${n}} U_{ii}`
                      : `\\det(A) = \\det(L) \\times \\det(U) = 1 \\times \\prod_{i=1}^{${n}} U_{ii}`
                  }
                />
              </div>
              {n <= 8 && (
                <p className="font-mono text-xs text-[var(--text-secondary)]">
                  = {result.rowExchanges % 2 === 1 ? "(-1) × " : ""}
                  {Array.from(result.determinant.diagonal).map(fmt).join(" × ")} ={" "}
                  <strong className="text-[var(--brand-forest)]">
                    {fmt(result.determinant.value)}
                  </strong>
                </p>
              )}
              {verification && (
                <p className="text-xs text-[var(--text-secondary)]">
                  Verification:{" "}
                  <strong className={verification.verified ? "text-[var(--status-success)]" : "text-[var(--status-error)]"}>
                    {verification.verified ? "Verified" : "Residual exceeded tolerance"}
                  </strong>{" "}
                  (max |residual| = {verification.maxAbsResidual.toExponential(3)}, tolerance ={" "}
                  {verification.tolerance.toExponential(3)})
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
