"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  Grid,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { DecompositionMethod, LUDecompositionResult } from "@/lib/math/lu-types";
import { buildPermutationMatrix } from "@/lib/math/matrix-storage";
import type { VerificationResult } from "@/lib/math/verification";
import { parseMatrixNumber } from "@/lib/parsers/number-parser";
import { estimateMatrixResources } from "@/lib/performance/resource-estimator";
import { formatDuration, formatNumber, type NumberDisplayFormat } from "@/lib/utils/number-formatter";
import { cn } from "@/lib/utils/cn";
import { MatrixActions } from "@/features/matrix/components/matrix-actions";
import { MatrixDisplay } from "@/features/matrix/components/matrix-display";
import { MatrixEditor } from "@/features/matrix/components/matrix-editor";
import { ImageScanner } from "@/features/import/components/image-scanner";
import { FileUpload } from "@/features/import/components/file-upload";
import { SolutionPanel, type SolutionDetailLevel } from "@/features/solution/components/solution-panel";
import { ExportMenu } from "@/features/export/components/export-menu";
import { PrintableSolution, type PrintMode } from "@/features/export/components/printable-solution";
import { EducationalReference } from "./educational-reference";
import { useComputationWorker } from "../hooks/use-computation-worker";

type InputTab = "manual" | "scan" | "file";

function createDefault3x3(): string[][] {
  return [
    ["3", "-0.1", "-0.2"],
    ["0.1", "7", "-0.3"],
    ["0.3", "-0.2", "10"],
  ];
}

function createZeroGrid(n: number): string[][] {
  return Array.from({ length: n }, () => Array.from({ length: n }, () => "0"));
}

function createIdentityGrid(n: number): string[][] {
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? "1" : "0"))
  );
}

export function CalculatorWorkspace() {
  const [n, setN] = useState<number>(3);
  const [rawGrid, setRawGrid] = useState<string[][]>(createDefault3x3);
  const [undoStack, setUndoStack] = useState<string[][][]>([]);
  const [redoStack, setRedoStack] = useState<string[][][]>([]);

  const [activeTab, setActiveTab] = useState<InputTab>("manual");
  const [method, setMethod] = useState<DecompositionMethod>("no_pivoting");
  const [precision, setPrecision] = useState<number>(6);
  const [displayFormat, setDisplayFormat] = useState<NumberDisplayFormat>("auto");
  const [detailLevel, setDetailLevel] = useState<SolutionDetailLevel>("full");

  const [result, setResult] = useState<LUDecompositionResult | null>(null);
  const [verification, setVerification] = useState<VerificationResult | null>(null);
  const [isOutdated, setIsOutdated] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showResidualMatrices, setShowResidualMatrices] = useState<boolean>(false);

  const [printMode, setPrintMode] = useState<PrintMode>("full");
  const [stageRange, setStageRange] = useState<{ start: number; end: number }>({ start: 1, end: 5 });

  const { isComputing, progress, runComputation, cancel } = useComputationWorker();

  const resourceEstimate = useMemo(() => estimateMatrixResources(n), [n]);

  const pushHistory = useCallback((currentGrid: string[][]) => {
    setUndoStack((prev) => [...prev.slice(-19), currentGrid.map((r) => [...r])]);
    setRedoStack([]);
  }, []);

  const markModified = useCallback(() => {
    if (result) setIsOutdated(true);
    setValidationError(null);
  }, [result]);

  const handleCellChange = useCallback(
    (row: number, col: number, value: string) => {
      setRawGrid((prev) => {
        const next = prev.map((r, ri) => (ri === row ? r.map((c, ci) => (ci === col ? value : c)) : r));
        return next;
      });
      markModified();
    },
    [markModified]
  );

  const handleBulkPaste = useCallback(
    (startRow: number, startCol: number, pastedGrid: string[][]) => {
      pushHistory(rawGrid);
      setRawGrid((prev) => {
        const next = prev.map((r) => [...r]);
        for (let r = 0; r < pastedGrid.length && startRow + r < n; r++) {
          for (let c = 0; c < pastedGrid[r].length && startCol + c < n; c++) {
            next[startRow + r][startCol + c] = pastedGrid[r][c];
          }
        }
        return next;
      });
      markModified();
    },
    [n, pushHistory, rawGrid, markModified]
  );

  const handleResize = useCallback(
    (newN: number) => {
      pushHistory(rawGrid);
      const nextGrid: string[][] = Array.from({ length: newN }, (_, r) =>
        Array.from({ length: newN }, (_, c) => rawGrid[r]?.[c] ?? (r === c ? "1" : "0"))
      );
      setN(newN);
      setRawGrid(nextGrid);
      setDetailLevel(estimateMatrixResources(newN).recommendedDetailLevel);
      setStageRange({ start: 1, end: Math.max(1, Math.min(5, newN - 1)) });
      markModified();
    },
    [pushHistory, rawGrid, markModified]
  );

  const handleLoadGrid = useCallback(
    (newGrid: string[][], newN?: number) => {
      pushHistory(rawGrid);
      const targetN = newN ?? newGrid.length;
      setN(targetN);
      setRawGrid(newGrid);
      setDetailLevel(estimateMatrixResources(targetN).recommendedDetailLevel);
      setStageRange({ start: 1, end: Math.max(1, Math.min(5, targetN - 1)) });
      setActiveTab("manual");
      markModified();
    },
    [pushHistory, rawGrid, markModified]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, rawGrid]);
    setUndoStack((u) => u.slice(0, -1));
    setN(prev.length);
    setRawGrid(prev);
    markModified();
  }, [undoStack, rawGrid, markModified]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, rawGrid]);
    setRedoStack((r) => r.slice(0, -1));
    setN(next.length);
    setRawGrid(next);
    markModified();
  }, [redoStack, rawGrid, markModified]);

  const executeCalculation = useCallback(
    async (overrideMethod?: DecompositionMethod) => {
      const activeMethod = overrideMethod ?? method;
      const data = new Float64Array(n * n);
      const errors: string[] = [];

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const parsed = parseMatrixNumber(rawGrid[r]?.[c] ?? "");
          if (!parsed.valid) {
            if (errors.length < 3) {
              errors.push(`Row ${r + 1}, Col ${c + 1}: ${parsed.error}`);
            }
          } else {
            data[r * n + c] = parsed.value;
          }
        }
      }

      if (errors.length > 0) {
        setValidationError(errors.join(" "));
        return;
      }

      setValidationError(null);
      setIsOutdated(false);

      try {
        const { result: calcResult, verification: verResult, cancelled } = await runComputation({
          method: activeMethod,
          n,
          data,
          recordHistory: true,
          recordCheckpoints: n <= 400,
          runVerification: true,
        });

        if (!cancelled) {
          setResult(calcResult);
          setVerification(verResult);
          if (overrideMethod) setMethod(overrideMethod);
        }
      } catch (err) {
        setValidationError(err instanceof Error ? err.message : "Calculation failed.");
      }
    },
    [method, n, rawGrid, runComputation]
  );

  const handleReset = () => {
    cancel();
    setResult(null);
    setVerification(null);
    setIsOutdated(false);
    setValidationError(null);
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Compact Hero */}
      <section className="no-print mb-8 border-b border-[var(--border-subtle)] pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--brand-forest)]">
          <span className="h-2 w-2 rounded-full bg-[var(--brand-lime)] ring-2 ring-[var(--brand-forest)]" />
          Institute of Computer Science, UPLB · Numerical and Symbolic Computation
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--brand-forest)] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          LU decomposition, made simple.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
          Decompose matrices, follow every calculation, and verify your results — all in one workspace.
        </p>
      </section>

      {/* Main Calculator Workspace */}
      <section
        id="calculator"
        className="no-print grid gap-6 lg:grid-cols-12 lg:items-start"
      >
        {/* Left Column: Input + Settings */}
        <div className="min-w-0 space-y-5 lg:col-span-6">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            {/* Input Method Tabs */}
            <div
              role="tablist"
              aria-label="Matrix input methods"
              className="grid grid-cols-3 gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-1"
            >
              {(
                [
                  { id: "manual", label: "Manual Input", icon: Grid },
                  { id: "scan", label: "Scan Image", icon: ImageIcon },
                  { id: "file", label: "Import File", icon: FileSpreadsheet },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "inline-flex h-10 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold transition-colors",
                      active
                        ? "bg-[var(--brand-forest)] text-white"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === "manual" && (
              <div className="space-y-4">
                <MatrixActions
                  n={n}
                  canUndo={undoStack.length > 0}
                  canRedo={redoStack.length > 0}
                  onResize={handleResize}
                  onLoadGrid={handleLoadGrid}
                  onClear={() => {
                    pushHistory(rawGrid);
                    setRawGrid(createZeroGrid(n));
                    markModified();
                  }}
                  onIdentity={() => {
                    pushHistory(rawGrid);
                    setRawGrid(createIdentityGrid(n));
                    markModified();
                  }}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                />

                {resourceEstimate.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-lg border border-[var(--status-warning)]/40 bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--text-primary)]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
                    <span>{w}</span>
                  </div>
                ))}

                <MatrixEditor
                  n={n}
                  rawGrid={rawGrid}
                  onCellChange={handleCellChange}
                  onBulkPaste={handleBulkPaste}
                  onReplaceFullMatrix={(grid) => handleLoadGrid(grid, grid.length)}
                />
              </div>
            )}

            {activeTab === "scan" && (
              <ImageScanner onImportMatrix={(grid, dim) => handleLoadGrid(grid, dim)} />
            )}

            {activeTab === "file" && (
              <FileUpload onImportMatrix={(grid, dim) => handleLoadGrid(grid, dim)} />
            )}
          </div>

          {/* Calculation Settings Card */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Calculation Settings</h2>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="method-select" className="block text-xs font-medium text-[var(--text-secondary)]">
                  Method
                </label>
                <select
                  id="method-select"
                  value={method}
                  onChange={(e) => {
                    setMethod(e.target.value as DecompositionMethod);
                    if (result) setIsOutdated(true);
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 text-xs font-semibold"
                >
                  <option value="no_pivoting">Standard (No Pivoting)</option>
                  <option value="partial_pivoting">Partial Pivoting (PA = LU)</option>
                </select>
              </div>

              <div>
                <label htmlFor="precision-select" className="block text-xs font-medium text-[var(--text-secondary)]">
                  Display Precision ({precision})
                </label>
                <input
                  id="precision-select"
                  type="range"
                  min={0}
                  max={15}
                  value={precision}
                  onChange={(e) => setPrecision(Number(e.target.value))}
                  className="mt-3 w-full accent-[var(--brand-forest)]"
                />
              </div>

              <div>
                <label htmlFor="format-select" className="block text-xs font-medium text-[var(--text-secondary)]">
                  Number Format
                </label>
                <select
                  id="format-select"
                  value={displayFormat}
                  onChange={(e) => setDisplayFormat(e.target.value as NumberDisplayFormat)}
                  className="mt-1 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 text-xs font-semibold"
                >
                  <option value="auto">Automatic</option>
                  <option value="decimal">Decimal</option>
                  <option value="scientific">Scientific</option>
                  <option value="fraction">Approx. Fraction</option>
                </select>
              </div>
            </div>

            {displayFormat === "fraction" && (
              <p className="text-[11px] text-[var(--text-secondary)]">
                Note: Fraction display converts IEEE 754 floating-point results into continued-fraction approximations for readability.
              </p>
            )}

            {validationError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-bg)] p-3 text-xs text-[var(--status-error)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {!isComputing ? (
                <button
                  type="button"
                  onClick={() => executeCalculation()}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--brand-forest)] px-5 text-sm font-bold text-white transition-colors hover:bg-[var(--bg-dark)]"
                >
                  <Calculator className="h-4 w-4 text-[var(--brand-lime)]" aria-hidden="true" />
                  Calculate LU Decomposition
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cancel}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--status-error)] px-5 text-sm font-bold text-white"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Cancel Calculation
                </button>
              )}

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Results, Determinant, Verification, Export */}
        <div className="min-w-0 space-y-5 lg:col-span-6">
          {/* Computing Progress State */}
          {isComputing && progress && (
            <div className="rounded-xl border border-[var(--brand-forest)]/30 bg-[var(--bg-surface)] p-6 space-y-3">
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-forest)]" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {progress.phase === "verify" ? "Verifying decomposition" : "Decomposing your matrix"}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {progress.phase === "decompose" && progress.totalStages
                      ? `Processing pivot ${progress.stage ?? 0} of ${progress.totalStages}`
                      : `Checking residual (${progress.percent}%)`}
                  </p>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                <div
                  className="h-full bg-[var(--brand-forest)] transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}

          {/* Empty State */}
          {!isComputing && !result && (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-soft-lime)] text-[var(--brand-forest)]">
                <Calculator className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                Your solution starts here.
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-[var(--text-secondary)]">
                Enter a matrix, scan an image, or import a file to calculate its LU decomposition.
              </p>
            </div>
          )}

          {/* Outdated Results Banner */}
          {result && isOutdated && !isComputing && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--status-warning)]/50 bg-[var(--status-warning-bg)] px-4 py-3 text-xs"
            >
              <span className="font-medium text-[var(--text-primary)]">
                Matrix input or method changed. Results below reflect your previous calculation.
              </span>
              <button
                type="button"
                onClick={() => executeCalculation()}
                className="inline-flex items-center gap-1 rounded-md bg-[var(--brand-forest)] px-3 py-1.5 font-semibold text-white"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Recalculate
              </button>
            </div>
          )}

          {/* Active Results */}
          {result && !isComputing && (
            <div className={cn("space-y-5", isOutdated && "opacity-70")}>
              {/* Zero Pivot Error Banner */}
              {result.status === "zero_pivot" && result.stoppedAt && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--status-error)]/40 bg-[var(--status-error-bg)] p-5 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-error)]" aria-hidden="true" />
                    <div>
                      <h2 className="text-base font-bold text-[var(--status-error)]">
                        A zero pivot was encountered
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                        At stage {result.stoppedAt.stage + 1}, pivot U[{result.stoppedAt.pivotRow + 1},{" "}
                        {result.stoppedAt.pivotCol + 1}] = 0. Forward elimination without pivoting cannot continue without a row exchange. You can inspect the completed steps below or retry using partial pivoting.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => executeCalculation("partial_pivoting")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-forest)] px-4 text-xs font-bold text-white hover:bg-[var(--bg-dark)]"
                  >
                    Retry with Partial Pivoting (PA = LU)
                  </button>
                </div>
              )}

              {/* Numerical Warnings */}
              {result.warnings
                .filter((w) => w.code !== "ZERO_PIVOT")
                .map((w, idx) => (
                  <div
                    key={idx}
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning-bg)] p-3.5 text-xs text-[var(--text-primary)]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
                    <span>{w.message}</span>
                  </div>
                ))}

              {/* L, U, (P) Matrices */}
              {result.status === "success" && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      Decomposition Results ({result.method === "partial_pivoting" ? "PA = LU" : "A = LU"})
                    </h2>
                    <span className="rounded-full bg-[var(--brand-soft-lime)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--brand-forest)]">
                      {result.n}×{result.n}
                    </span>
                  </div>

                  <div>
                    <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                      Lower Triangular Matrix L (unit diagonal)
                    </h3>
                    <MatrixDisplay
                      label="Lower Triangular Matrix L"
                      data={result.L}
                      n={result.n}
                      precision={precision}
                      format={displayFormat}
                      highlightMode="lower"
                    />
                  </div>

                  <div>
                    <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                      Upper Triangular Matrix U
                    </h3>
                    <MatrixDisplay
                      label="Upper Triangular Matrix U"
                      data={result.U}
                      n={result.n}
                      precision={precision}
                      format={displayFormat}
                      highlightMode="upper"
                    />
                  </div>

                  {result.method === "partial_pivoting" && (
                    <div>
                      <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                        Permutation Matrix P ({result.rowExchanges} row exchange{result.rowExchanges === 1 ? "" : "s"})
                      </h3>
                      <MatrixDisplay
                        label="Permutation Matrix P"
                        data={buildPermutationMatrix(result.perm).data}
                        n={result.n}
                        precision={0}
                        format="decimal"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Determinant & Verification Cards */}
              {result.status === "success" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Determinant */}
                  {result.determinant && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Determinant det(A)
                      </h3>
                      <p className="font-mono text-2xl font-extrabold text-[var(--brand-forest)] tabular-nums">
                        {result.determinant.overflowed || result.determinant.underflowed
                          ? result.determinant.scientific
                            ? `${result.determinant.scientific.mantissa.toFixed(4)} × 10^${result.determinant.scientific.exponent}`
                            : String(result.determinant.value)
                          : formatNumber(result.determinant.value, precision, displayFormat)}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {result.determinant.isSingular
                          ? "Singular matrix (det = 0)"
                          : result.determinant.overflowed
                            ? `log10(|det|) = ${result.determinant.log10Abs.toFixed(4)} (IEEE 754 overflow)`
                            : result.method === "partial_pivoting"
                              ? `(-1)^${result.rowExchanges} × ∏ diag(U)`
                              : "det(L) × det(U) = 1 × ∏ diag(U)"}
                      </p>
                    </div>
                  )}

                  {/* Verification */}
                  {verification && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={cn(
                            "h-4 w-4",
                            verification.verified ? "text-[var(--status-success)]" : "text-[var(--status-error)]"
                          )}
                          aria-hidden="true"
                        />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          {verification.verified ? "Decomposition verified" : "Verification warning"}
                        </h3>
                      </div>
                      <p className="font-mono text-sm font-bold text-[var(--text-primary)]">
                        Max |Residual|: {verification.maxAbsResidual.toExponential(3)}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Relative: {verification.relativeResidual.toExponential(2)} · Tol:{" "}
                        {verification.tolerance.toExponential(2)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowResidualMatrices((v) => !v)}
                        className="text-xs font-semibold text-[var(--brand-forest)] hover:underline"
                      >
                        {showResidualMatrices ? "Hide LU & Residual" : "Inspect LU & Residual"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {showResidualMatrices && verification && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
                  <div>
                    <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                      Reconstructed Matrix (L × U)
                    </h3>
                    <MatrixDisplay
                      label="Reconstructed L times U"
                      data={verification.reconstructed}
                      n={verification.n}
                      precision={precision}
                      format={displayFormat}
                    />
                  </div>
                  <div>
                    <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                      Residual Matrix ({result.method === "partial_pivoting" ? "PA − LU" : "A − LU"})
                    </h3>
                    <MatrixDisplay
                      label="Residual Matrix"
                      data={verification.residual}
                      n={verification.n}
                      precision={precision}
                      format="scientific"
                    />
                  </div>
                </div>
              )}

              {/* Calculation Statistics */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <span className="text-[var(--text-secondary)]">Entries</span>
                    <p className="font-mono font-bold">{(result.n * result.n).toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">Elimination Ops</span>
                    <p className="font-mono font-bold">{result.totalEliminationOps.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">Decompose Time</span>
                    <p className="font-mono font-bold">{formatDuration(result.durationMs)}</p>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">Verify Time</span>
                    <p className="font-mono font-bold">
                      {verification ? formatDuration(verification.durationMs) : "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Print & Export Controls */}
              <ExportMenu
                result={result}
                verification={verification}
                precision={precision}
                format={displayFormat}
                printMode={printMode}
                stageRange={stageRange}
                onPrintModeChange={setPrintMode}
                onStageRangeChange={setStageRange}
              />
            </div>
          )}
        </div>
      </section>

      {/* Complete Step-by-Step Solution */}
      {result && !isComputing && (
        <SolutionPanel
          result={result}
          verification={verification}
          precision={precision}
          format={displayFormat}
          detailLevel={detailLevel}
          onDetailLevelChange={setDetailLevel}
        />
      )}

      {/* Educational Reference */}
      <EducationalReference />

      {/* Dedicated Print-Only Full Solution */}
      <PrintableSolution
        result={result}
        verification={verification}
        precision={precision}
        format={displayFormat}
        printMode={printMode}
        stageRange={stageRange}
      />
    </div>
  );
}
