"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Printer } from "lucide-react";
import { buildPermutationMatrix } from "@/lib/math/matrix-storage";
import type { LUDecompositionResult } from "@/lib/math/lu-types";
import type { VerificationResult } from "@/lib/math/verification";
import {
  formatMatrixAsCSV,
  formatMatrixAsLatex,
  formatMatrixAsMatlab,
  formatMatrixAsPython,
  formatMatrixAsR,
  formatMatrixAsText,
  generateFullSolutionText,
  generateJSONExport,
} from "@/lib/export/export-formats";
import { formatNumber, type NumberDisplayFormat } from "@/lib/utils/number-formatter";
import type { PrintMode } from "./printable-solution";

interface ExportMenuProps {
  result: LUDecompositionResult;
  verification: VerificationResult | null;
  precision: number;
  format: NumberDisplayFormat;
  printMode: PrintMode;
  stageRange: { start: number; end: number };
  onPrintModeChange: (mode: PrintMode) => void;
  onStageRangeChange: (range: { start: number; end: number }) => void;
}

type CopyCodeFormat = "text" | "latex" | "python" | "r" | "matlab";

export function ExportMenu({
  result,
  verification,
  precision,
  format,
  printMode,
  stageRange,
  onPrintModeChange,
  onStageRangeChange,
}: ExportMenuProps) {
  const [copyFormat, setCopyFormat] = useState<CopyCodeFormat>("text");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  const copyToClipboard = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const formatMatrixByCode = (name: string, data: Float64Array) => {
    switch (copyFormat) {
      case "latex":
        return formatMatrixAsLatex(data, result.n, precision, format);
      case "python":
        return formatMatrixAsPython(name, data, result.n, precision, format);
      case "r":
        return formatMatrixAsR(name, data, result.n, precision, format);
      case "matlab":
        return formatMatrixAsMatlab(name, data, result.n, precision, format);
      default:
        return formatMatrixAsText(data, result.n, precision, format);
    }
  };

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    setShowPrintModal(false);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  return (
    <div className="no-print rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Print &amp; Export Solution</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Copy matrices in code/LaTeX formats, download complete logs, or print to PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Copy format"
            value={copyFormat}
            onChange={(e) => setCopyFormat(e.target.value as CopyCodeFormat)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 text-xs font-medium"
          >
            <option value="text">Plain Text</option>
            <option value="latex">LaTeX</option>
            <option value="python">Python (NumPy)</option>
            <option value="r">R</option>
            <option value="matlab">MATLAB / Octave</option>
          </select>

          <button
            type="button"
            onClick={() => setShowPrintModal((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-forest)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Quick Copy & Download Buttons */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "A", label: "Copy A", text: formatMatrixByCode("A", result.A) },
          { key: "L", label: "Copy L", text: formatMatrixByCode("L", result.L) },
          { key: "U", label: "Copy U", text: formatMatrixByCode("U", result.U) },
          ...(result.method === "partial_pivoting"
            ? [
                {
                  key: "P",
                  label: "Copy P",
                  text: formatMatrixByCode("P", buildPermutationMatrix(result.perm).data),
                },
              ]
            : []),
          ...(result.determinant
            ? [
                {
                  key: "det",
                  label: "Copy det(A)",
                  text: formatNumber(result.determinant.value, precision, format),
                },
              ]
            : []),
          {
            key: "full",
            label: "Copy Full Solution",
            text: generateFullSolutionText(result, verification, precision, format, {
              includeIntermediateMatrices: result.n <= 8,
            }),
          },
        ].map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => copyToClipboard(btn.key, btn.text)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
          >
            {copiedKey === btn.key ? (
              <Check className="h-3.5 w-3.5 text-[var(--brand-emerald)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            )}
            {copiedKey === btn.key ? "Copied" : btn.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() =>
            triggerDownload(
              `lu-solution-${result.n}x${result.n}.txt`,
              generateFullSolutionText(result, verification, precision, format, {
                includeIntermediateMatrices: result.n <= 10,
              }),
              "text/plain;charset=utf-8"
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-white px-2.5 text-xs font-medium hover:border-[var(--brand-forest)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download TXT
        </button>

        <button
          type="button"
          onClick={() =>
            triggerDownload(
              `lu-result-${result.n}x${result.n}.json`,
              generateJSONExport(result, verification),
              "application/json;charset=utf-8"
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-white px-2.5 text-xs font-medium hover:border-[var(--brand-forest)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download JSON
        </button>

        <button
          type="button"
          onClick={() =>
            triggerDownload(
              `lu-matrices-${result.n}x${result.n}.csv`,
              `# Matrix L\n${formatMatrixAsCSV(result.L, result.n, precision, format)}\n\n# Matrix U\n${formatMatrixAsCSV(result.U, result.n, precision, format)}`,
              "text/csv;charset=utf-8"
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-white px-2.5 text-xs font-medium hover:border-[var(--brand-forest)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV
        </button>

        <button
          type="button"
          onClick={() =>
            triggerDownload(
              `lu-matrices-${result.n}x${result.n}.tex`,
              `% L Matrix\nL = ${formatMatrixAsLatex(result.L, result.n, precision, format)}\n\n% U Matrix\nU = ${formatMatrixAsLatex(result.U, result.n, precision, format)}`,
              "application/x-tex;charset=utf-8"
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-white px-2.5 text-xs font-medium hover:border-[var(--brand-forest)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export LaTeX
        </button>
      </div>

      {/* Print Options Panel */}
      {showPrintModal && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
              Print / Save as PDF Options
            </h4>
            <button
              type="button"
              onClick={() => setShowPrintModal(false)}
              className="text-xs text-[var(--text-secondary)] hover:underline"
            >
              Close
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                { id: "full", label: "Full Solution", desc: "All steps, multipliers & matrices" },
                { id: "compact", label: "Compact Solution", desc: "All operations & final results" },
                { id: "results", label: "Results Only", desc: "A, L, U, determinant & verification" },
                { id: "range", label: "Selected Pivots", desc: "Choose pivot column range" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPrintModeChange(opt.id)}
                className={`rounded-lg border p-2.5 text-left transition-colors ${
                  printMode === opt.id
                    ? "border-[var(--brand-forest)] bg-[var(--brand-soft-lime)]/50"
                    : "border-[var(--border-subtle)] bg-white"
                }`}
              >
                <p className="text-xs font-bold text-[var(--text-primary)]">{opt.label}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{opt.desc}</p>
              </button>
            ))}
          </div>

          {printMode === "range" && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span>Pivot columns from</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, result.n - 1)}
                value={stageRange.start}
                onChange={(e) =>
                  onStageRangeChange({ ...stageRange, start: Math.max(1, parseInt(e.target.value, 10) || 1) })
                }
                className="h-7 w-16 rounded border border-[var(--border-subtle)] bg-white px-2 font-mono"
              />
              <span>to</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, result.n - 1)}
                value={stageRange.end}
                onChange={(e) =>
                  onStageRangeChange({ ...stageRange, end: Math.max(1, parseInt(e.target.value, 10) || 1) })
                }
                className="h-7 w-16 rounded border border-[var(--border-subtle)] bg-white px-2 font-mono"
              />
            </div>
          )}

          {result.n >= 20 && printMode === "full" && (
            <p className="text-xs text-[var(--status-warning)]">
              Large matrix notice ({result.n}×{result.n}): Full printing may generate many pages. Consider Compact Solution, Results Only, or TXT/JSON download for faster output.
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-forest)] px-4 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Open Print / PDF Dialog
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
