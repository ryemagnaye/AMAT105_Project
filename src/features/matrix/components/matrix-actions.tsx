"use client";

import React, { useState } from "react";
import {
  ClipboardPaste,
  Eraser,
  Grid3X3,
  Redo2,
  Shuffle,
  Sparkles,
  Undo2,
  AlertTriangle,
} from "lucide-react";
import { MATRIX_EXAMPLES, generateRandomMatrixStrings } from "../constants/examples";
import { parseTextMatrix } from "@/lib/parsers/matrix-parser";
import { cn } from "@/lib/utils/cn";

interface MatrixActionsProps {
  n: number;
  canUndo: boolean;
  canRedo: boolean;
  onResize: (newN: number) => void;
  onLoadGrid: (grid: string[][], newN?: number) => void;
  onClear: () => void;
  onIdentity: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

const PRESET_DIMENSIONS = [2, 3, 4, 5, 10, 50, 100];

export function MatrixActions({
  n,
  canUndo,
  canRedo,
  onResize,
  onLoadGrid,
  onClear,
  onIdentity,
  onUndo,
  onRedo,
}: MatrixActionsProps) {
  const [customDim, setCustomDim] = useState(String(n));
  const [pendingShrinkDim, setPendingShrinkDim] = useState<number | null>(null);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);

  const [showRandomPopover, setShowRandomPopover] = useState(false);
  const [randMin, setRandMin] = useState("-10");
  const [randMax, setRandMax] = useState("10");
  const [randMode, setRandMode] = useState<"integer" | "decimal">("integer");
  const [randDiagDom, setRandDiagDom] = useState(true);

  const requestResize = (targetN: number) => {
    if (!Number.isInteger(targetN) || targetN < 1) return;
    if (targetN === n) return;
    if (targetN < n) {
      setPendingShrinkDim(targetN);
    } else {
      setCustomDim(String(targetN));
      onResize(targetN);
    }
  };

  const handleCustomDimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customDim, 10);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 1000) {
      requestResize(parsed);
    }
  };

  const handleApplyPaste = () => {
    const parsed = parseTextMatrix(pasteText);
    if (!parsed.valid) {
      setPasteError(parsed.errors.join(" "));
      return;
    }
    setPasteError(null);
    onLoadGrid(parsed.rawGrid, parsed.n);
    setCustomDim(String(parsed.n));
    setShowPasteModal(false);
    setPasteText("");
  };

  const handleGenerateRandom = () => {
    const min = Number(randMin);
    const max = Number(randMax);
    const grid = generateRandomMatrixStrings(n, {
      min: Number.isFinite(min) ? min : -10,
      max: Number.isFinite(max) ? max : 10,
      mode: randMode,
      diagonallyDominant: randDiagDom,
    });
    onLoadGrid(grid);
    setShowRandomPopover(false);
  };

  return (
    <div className="space-y-3">
      {/* Dimension controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--text-secondary)]">
            Dimension:
          </span>
          {PRESET_DIMENSIONS.map((dim) => (
            <button
              key={dim}
              type="button"
              onClick={() => requestResize(dim)}
              className={cn(
                "h-8 min-w-[44px] rounded-md border px-2 font-mono text-xs font-semibold transition-colors",
                n === dim
                  ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-white"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
              )}
            >
              {dim}×{dim}
            </button>
          ))}
        </div>

        <form onSubmit={handleCustomDimSubmit} className="flex items-center gap-1.5">
          <label htmlFor="custom-dim-input" className="text-xs font-medium text-[var(--text-secondary)]">
            Custom n:
          </label>
          <input
            id="custom-dim-input"
            type="number"
            min={1}
            max={1000}
            value={customDim}
            onChange={(e) => setCustomDim(e.target.value)}
            className="h-8 w-16 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-xs"
          />
          <button
            type="submit"
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
          >
            Resize
          </button>
        </form>
      </div>

      {/* Destructive resize confirmation banner */}
      {pendingShrinkDim !== null && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-warning)]/40 bg-[var(--status-warning-bg)] px-3 py-2 text-xs text-[var(--text-primary)]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--status-warning)]" aria-hidden="true" />
            <span>
              Resizing from {n}×{n} to {pendingShrinkDim}×{pendingShrinkDim} will truncate outer rows and columns.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const target = pendingShrinkDim;
                setPendingShrinkDim(null);
                setCustomDim(String(target));
                onResize(target);
              }}
              className="rounded bg-[var(--status-warning)] px-2.5 py-1 font-semibold text-white"
            >
              Confirm Resize
            </button>
            <button
              type="button"
              onClick={() => setPendingShrinkDim(null)}
              className="rounded border border-[var(--border-subtle)] bg-white px-2.5 py-1 font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Action toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Load Example Select */}
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--brand-emerald)]" aria-hidden="true" />
          <select
            aria-label="Load matrix example"
            defaultValue=""
            onChange={(e) => {
              const ex = MATRIX_EXAMPLES.find((item) => item.id === e.target.value);
              if (ex) {
                onLoadGrid(ex.generate(), ex.dimension);
                setCustomDim(String(ex.dimension));
              }
              e.target.value = "";
            }}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
          >
            <option value="" disabled>
              Load Example...
            </option>
            {MATRIX_EXAMPLES.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            const ex = MATRIX_EXAMPLES[0];
            onLoadGrid(ex.generate(), ex.dimension);
            setCustomDim(String(ex.dimension));
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-soft-lime)] px-3 text-xs font-bold text-[var(--brand-forest)] transition-colors hover:bg-[var(--brand-lime)]"
        >
          Worked Example (3×3)
        </button>

        <button
          type="button"
          onClick={() => setShowPasteModal((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
        >
          <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
          Paste Matrix
        </button>

        <button
          type="button"
          onClick={() => setShowRandomPopover((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          Random
        </button>

        <button
          type="button"
          onClick={onIdentity}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-forest)]"
        >
          <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
          Identity
        </button>

        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--status-error)] hover:text-[var(--status-error)]"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo matrix edit"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo matrix edit"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Paste Matrix Panel */}
      {showPasteModal && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="paste-matrix-textarea" className="text-xs font-semibold text-[var(--text-primary)]">
              Paste matrix (spaces, commas, tabs, or semicolons; dimensions auto-detected)
            </label>
            <button
              type="button"
              onClick={() => setShowPasteModal(false)}
              className="text-xs text-[var(--text-secondary)] hover:underline"
            >
              Close
            </button>
          </div>
          <textarea
            id="paste-matrix-textarea"
            rows={4}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={"3  -0.1  -0.2\n0.1  7  -0.3\n0.3  -0.2  10"}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 font-mono text-xs"
          />
          {pasteError && (
            <p className="text-xs text-[var(--status-error)]">{pasteError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleApplyPaste}
              className="rounded-md bg-[var(--brand-forest)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
            >
              Apply Pasted Matrix
            </button>
          </div>
        </div>
      )}

      {/* Random Matrix Generator Panel */}
      {showRandomPopover && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Random {n}×{n} Matrix Options
            </span>
            <button
              type="button"
              onClick={() => setShowRandomPopover(false)}
              className="text-xs text-[var(--text-secondary)] hover:underline"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)]" htmlFor="rand-min">
                Min Value
              </label>
              <input
                id="rand-min"
                type="number"
                value={randMin}
                onChange={(e) => setRandMin(e.target.value)}
                className="mt-1 h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)]" htmlFor="rand-max">
                Max Value
              </label>
              <input
                id="rand-max"
                type="number"
                value={randMax}
                onChange={(e) => setRandMax(e.target.value)}
                className="mt-1 h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)]" htmlFor="rand-mode">
                Mode
              </label>
              <select
                id="rand-mode"
                value={randMode}
                onChange={(e) => setRandMode(e.target.value as "integer" | "decimal")}
                className="mt-1 h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs"
              >
                <option value="integer">Integers</option>
                <option value="decimal">Decimals</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={randDiagDom}
                  onChange={(e) => setRandDiagDom(e.target.checked)}
                  className="rounded border-[var(--border-subtle)]"
                />
                Diagonally dominant
              </label>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleGenerateRandom}
              className="rounded-md bg-[var(--brand-forest)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
            >
              Generate Matrix
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
