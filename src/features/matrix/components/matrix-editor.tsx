"use client";

import React, { useCallback, useRef, useState } from "react";
import { parseMatrixNumber } from "@/lib/parsers/number-parser";
import { parseTextMatrix } from "@/lib/parsers/matrix-parser";
import { cn } from "@/lib/utils/cn";

interface MatrixEditorProps {
  n: number;
  rawGrid: string[][];
  onCellChange: (row: number, col: number, value: string) => void;
  onBulkPaste?: (startRow: number, startCol: number, parsedGrid: string[][]) => void;
  onReplaceFullMatrix?: (newGrid: string[][]) => void;
}

const CELL_W = 84;
const CELL_H = 44;
const HEADER_W = 44;
const HEADER_H = 32;
const VIEWPORT_W = 540;
const VIEWPORT_H = 380;

export function MatrixEditor({
  n,
  rawGrid,
  onCellChange,
  onBulkPaste,
  onReplaceFullMatrix,
}: MatrixEditorProps) {
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);
  const [jumpRow, setJumpRow] = useState("1");
  const [jumpCol, setJumpCol] = useState("1");
  const [scrollPos, setScrollPos] = useState({ top: 0, left: 0 });
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const isVirtualized = n > 12;

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>, startR: number, startC: number) => {
      const text = e.clipboardData.getData("text");
      if (!text || (!text.includes("\n") && !text.includes("\t") && !text.includes(","))) {
        return; // Normal single-cell paste
      }
      e.preventDefault();
      const parsed = parseTextMatrix(text);
      if (parsed.rawGrid.length > 0) {
        if (startR === 0 && startC === 0 && parsed.valid && parsed.n !== n && onReplaceFullMatrix) {
          onReplaceFullMatrix(parsed.rawGrid);
        } else if (onBulkPaste) {
          onBulkPaste(startR, startC, parsed.rawGrid);
        }
      }
    },
    [n, onBulkPaste, onReplaceFullMatrix]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
      let nextR = r;
      let nextC = c;
      if (e.key === "ArrowUp") nextR = Math.max(0, r - 1);
      else if (e.key === "ArrowDown" || e.key === "Enter") nextR = Math.min(n - 1, r + 1);
      else if (e.key === "ArrowLeft" && e.currentTarget.selectionStart === 0) nextC = Math.max(0, c - 1);
      else if (
        e.key === "ArrowRight" &&
        e.currentTarget.selectionStart === e.currentTarget.value.length
      ) {
        nextC = Math.min(n - 1, c + 1);
      } else {
        return;
      }

      if (nextR !== r || nextC !== c) {
        e.preventDefault();
        setSelectedCell({ r: nextR, c: nextC });
        const nextInput = document.querySelector<HTMLInputElement>(
          `[data-matrix-cell="${nextR}-${nextC}"]`
        );
        nextInput?.focus();
        nextInput?.select();
      }
    },
    [n]
  );

  const handleJumpToCell = (e: React.FormEvent) => {
    e.preventDefault();
    const r = Math.max(1, Math.min(n, parseInt(jumpRow, 10) || 1)) - 1;
    const c = Math.max(1, Math.min(n, parseInt(jumpCol, 10) || 1)) - 1;
    setSelectedCell({ r, c });
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: Math.max(0, r * CELL_H - VIEWPORT_H / 3),
        left: Math.max(0, c * CELL_W - VIEWPORT_W / 3),
        behavior: "smooth",
      });
    }
  };

  if (!isVirtualized) {
    return (
      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-full sm:min-w-0">
          {/* Column headers */}
          <div className="mb-1 flex items-center pl-10">
            {Array.from({ length: n }, (_, c) => (
              <div
                key={`col-${c}`}
                className="mx-1 w-[74px] text-center font-mono text-[11px] font-semibold text-[var(--text-secondary)] sm:w-[82px]"
              >
                C{c + 1}
              </div>
            ))}
          </div>

          <div className="flex items-stretch">
            {/* Row labels */}
            <div className="flex flex-col justify-around pr-2">
              {Array.from({ length: n }, (_, r) => (
                <div
                  key={`row-${r}`}
                  className="flex h-11 items-center justify-end font-mono text-[11px] font-semibold text-[var(--text-secondary)]"
                >
                  R{r + 1}
                </div>
              ))}
            </div>

            {/* Matrix with brackets */}
            <div className="matrix-bracket-container bg-[var(--bg-surface)]">
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${n}, minmax(74px, 82px))` }}
                role="grid"
                aria-label={`${n} by ${n} input matrix A`}
              >
                {rawGrid.map((row, r) =>
                  row.map((val, c) => {
                    const parsed = parseMatrixNumber(val);
                    const isSelected = selectedCell?.r === r && selectedCell?.c === c;
                    return (
                      <input
                        key={`${r}-${c}`}
                        data-matrix-cell={`${r}-${c}`}
                        type="text"
                        inputMode="decimal"
                        aria-label={`Row ${r + 1}, Column ${c + 1}`}
                        aria-invalid={!parsed.valid}
                        value={val}
                        onFocus={(e) => {
                          setSelectedCell({ r, c });
                          e.currentTarget.select();
                        }}
                        onChange={(e) => onCellChange(r, c, e.target.value)}
                        onPaste={(e) => handlePaste(e, r, c)}
                        onKeyDown={(e) => handleKeyDown(e, r, c)}
                        className={cn(
                          "h-11 w-full rounded-md border px-2 text-center font-mono text-sm transition-colors",
                          !parsed.valid
                            ? "border-[var(--status-error)] bg-[var(--status-error-bg)] text-[var(--status-error)]"
                            : isSelected
                              ? "border-[var(--brand-forest)] bg-[var(--brand-soft-lime)]/40 text-[var(--text-primary)] ring-1 ring-[var(--brand-forest)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                        )}
                      />
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Virtualized 2D grid for n > 12 (supports 100×100, 500×500, 1000×1000+)
  const totalWidth = HEADER_W + n * CELL_W;
  const totalHeight = HEADER_H + n * CELL_H;
  const overscan = 2;
  const startRow = Math.max(0, Math.floor(scrollPos.top / CELL_H) - overscan);
  const endRow = Math.min(n - 1, Math.ceil((scrollPos.top + VIEWPORT_H) / CELL_H) + overscan);
  const startCol = Math.max(0, Math.floor(scrollPos.left / CELL_W) - overscan);
  const endCol = Math.min(n - 1, Math.ceil((scrollPos.left + VIEWPORT_W) / CELL_W) + overscan);

  const visibleRows: number[] = [];
  for (let r = startRow; r <= endRow; r++) visibleRows.push(r);
  const visibleCols: number[] = [];
  for (let c = startCol; c <= endCol; c++) visibleCols.push(c);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span>
          Virtualized grid ({n}×{n} = {(n * n).toLocaleString()} cells) · Rendering rows {startRow + 1}–{endRow + 1}, cols {startCol + 1}–{endCol + 1}
        </span>
        <form onSubmit={handleJumpToCell} className="flex items-center gap-1.5">
          <label className="font-medium" htmlFor="jump-row-input">
            Jump:
          </label>
          <input
            id="jump-row-input"
            type="number"
            min={1}
            max={n}
            value={jumpRow}
            onChange={(e) => setJumpRow(e.target.value)}
            className="h-7 w-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 font-mono text-xs"
            aria-label="Jump to row"
          />
          <span>×</span>
          <input
            type="number"
            min={1}
            max={n}
            value={jumpCol}
            onChange={(e) => setJumpCol(e.target.value)}
            className="h-7 w-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 font-mono text-xs"
            aria-label="Jump to column"
          />
          <button
            type="submit"
            className="h-7 rounded bg-[var(--brand-forest)] px-2.5 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
          >
            Go
          </button>
        </form>
      </div>

      <div
        ref={scrollContainerRef}
        onScroll={(e) =>
          setScrollPos({
            top: e.currentTarget.scrollTop,
            left: e.currentTarget.scrollLeft,
          })
        }
        className="relative h-[380px] w-full overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        role="grid"
        aria-label={`Virtualized ${n} by ${n} input matrix A`}
      >
        <div style={{ width: totalWidth, height: totalHeight, position: "relative" }}>
          {/* Top-left corner */}
          <div
            style={{ width: HEADER_W, height: HEADER_H }}
            className="sticky top-0 left-0 z-30 flex items-center justify-center border-r border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] font-mono text-[10px] font-bold text-[var(--text-secondary)]"
          >
            A
          </div>

          {/* Visible column headers */}
          {visibleCols.map((c) => (
            <div
              key={`vh-col-${c}`}
              style={{
                position: "absolute",
                top: scrollPos.top,
                left: HEADER_W + c * CELL_W,
                width: CELL_W,
                height: HEADER_H,
              }}
              className="z-20 flex items-center justify-center border-r border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] font-mono text-[11px] font-semibold text-[var(--text-secondary)]"
            >
              C{c + 1}
            </div>
          ))}

          {/* Visible row headers */}
          {visibleRows.map((r) => (
            <div
              key={`vh-row-${r}`}
              style={{
                position: "absolute",
                top: HEADER_H + r * CELL_H,
                left: scrollPos.left,
                width: HEADER_W,
                height: CELL_H,
              }}
              className="z-20 flex items-center justify-center border-r border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] font-mono text-[11px] font-semibold text-[var(--text-secondary)]"
            >
              R{r + 1}
            </div>
          ))}

          {/* Visible cells */}
          {visibleRows.map((r) =>
            visibleCols.map((c) => {
              const val = rawGrid[r]?.[c] ?? "0";
              const parsed = parseMatrixNumber(val);
              const isSelected = selectedCell?.r === r && selectedCell?.c === c;
              return (
                <div
                  key={`vc-${r}-${c}`}
                  style={{
                    position: "absolute",
                    top: HEADER_H + r * CELL_H,
                    left: HEADER_W + c * CELL_W,
                    width: CELL_W,
                    height: CELL_H,
                  }}
                  className="p-0.5"
                >
                  <input
                    data-matrix-cell={`${r}-${c}`}
                    type="text"
                    inputMode="decimal"
                    aria-label={`Row ${r + 1}, Column ${c + 1}`}
                    aria-invalid={!parsed.valid}
                    value={val}
                    onFocus={(e) => {
                      setSelectedCell({ r, c });
                      e.currentTarget.select();
                    }}
                    onChange={(e) => onCellChange(r, c, e.target.value)}
                    onPaste={(e) => handlePaste(e, r, c)}
                    onKeyDown={(e) => handleKeyDown(e, r, c)}
                    className={cn(
                      "h-full w-full rounded border px-1.5 text-center font-mono text-xs transition-colors",
                      !parsed.valid
                        ? "border-[var(--status-error)] bg-[var(--status-error-bg)] text-[var(--status-error)]"
                        : isSelected
                          ? "border-[var(--brand-forest)] bg-[var(--brand-soft-lime)]/50 ring-1 ring-[var(--brand-forest)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-page)] hover:border-[var(--border-strong)]"
                    )}
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
