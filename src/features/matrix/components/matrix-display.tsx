"use client";

import React, { useRef, useState } from "react";
import { formatNumber, type NumberDisplayFormat } from "@/lib/utils/number-formatter";
import { cn } from "@/lib/utils/cn";

interface MatrixDisplayProps {
  label: string;
  data: Float64Array;
  n: number;
  precision: number;
  format: NumberDisplayFormat;
  highlightMode?: "none" | "lower" | "upper" | "diagonal";
  highlightCell?: { row: number; col: number } | null;
}

const CELL_W = 92;
const CELL_H = 34;
const HEADER_W = 42;
const HEADER_H = 28;
const VIEWPORT_H = 280;

export function MatrixDisplay({
  label,
  data,
  n,
  precision,
  format,
  highlightMode = "none",
  highlightCell = null,
}: MatrixDisplayProps) {
  const [scrollPos, setScrollPos] = useState({ top: 0, left: 0 });
  const [jumpR, setJumpR] = useState("1");
  const [jumpC, setJumpC] = useState("1");
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isVirtualized = n > 14;

  const getCellStyle = (r: number, c: number) => {
    if (highlightCell && highlightCell.row === r && highlightCell.col === c) {
      return "bg-[var(--brand-lime)] font-bold text-[var(--brand-forest)] ring-1 ring-[var(--brand-forest)]";
    }
    if (highlightMode === "lower") {
      if (r === c) return "bg-[var(--brand-soft-lime)]/70 font-semibold text-[var(--brand-forest)]";
      if (r > c) return "text-[var(--text-primary)] font-medium";
      return "text-[var(--text-secondary)]/60";
    }
    if (highlightMode === "upper") {
      if (r === c) return "bg-[var(--brand-soft-lime)]/70 font-semibold text-[var(--brand-forest)]";
      if (r < c) return "text-[var(--text-primary)] font-medium";
      return "text-[var(--text-secondary)]/60";
    }
    if (highlightMode === "diagonal" && r === c) {
      return "bg-[var(--brand-soft-lime)]/70 font-semibold text-[var(--brand-forest)]";
    }
    return "text-[var(--text-primary)]";
  };

  if (!isVirtualized) {
    return (
      <div className="overflow-x-auto py-1">
        <div className="matrix-bracket-container bg-[var(--bg-surface)]">
          <table
            className="border-collapse font-mono text-xs sm:text-sm"
            aria-label={label}
          >
            <tbody>
              {Array.from({ length: n }, (_, r) => (
                <tr key={`r-${r}`}>
                  {Array.from({ length: n }, (_, c) => {
                    const val = data[r * n + c];
                    return (
                      <td
                        key={`c-${c}`}
                        className={cn(
                          "min-w-[60px] rounded px-2.5 py-1.5 text-right tabular-nums",
                          getCellStyle(r, c)
                        )}
                      >
                        {formatNumber(val, precision, format)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Virtualized display for n > 14
  const totalW = HEADER_W + n * CELL_W;
  const totalH = HEADER_H + n * CELL_H;
  const overscan = 2;
  const startRow = Math.max(0, Math.floor(scrollPos.top / CELL_H) - overscan);
  const endRow = Math.min(n - 1, Math.ceil((scrollPos.top + VIEWPORT_H) / CELL_H) + overscan);
  const startCol = Math.max(0, Math.floor(scrollPos.left / CELL_W) - overscan);
  const endCol = Math.min(n - 1, Math.ceil((scrollPos.left + 520) / CELL_W) + overscan);

  const visibleRows: number[] = [];
  for (let r = startRow; r <= endRow; r++) visibleRows.push(r);
  const visibleCols: number[] = [];
  for (let c = startCol; c <= endCol; c++) visibleCols.push(c);

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const r = Math.max(1, Math.min(n, parseInt(jumpR, 10) || 1)) - 1;
    const c = Math.max(1, Math.min(n, parseInt(jumpC, 10) || 1)) - 1;
    containerRef.current?.scrollTo({
      top: Math.max(0, r * CELL_H - 100),
      left: Math.max(0, c * CELL_W - 150),
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span>
          {n}×{n} virtualized view · Rows {startRow + 1}–{endRow + 1}, Cols {startCol + 1}–{endCol + 1}
        </span>
        <form onSubmit={handleJump} className="flex items-center gap-1">
          <input
            type="number"
            min={1}
            max={n}
            value={jumpR}
            onChange={(e) => setJumpR(e.target.value)}
            className="h-6 w-12 rounded border border-[var(--border-subtle)] px-1 font-mono text-xs"
            aria-label={`${label} jump row`}
          />
          <span>×</span>
          <input
            type="number"
            min={1}
            max={n}
            value={jumpC}
            onChange={(e) => setJumpC(e.target.value)}
            className="h-6 w-12 rounded border border-[var(--border-subtle)] px-1 font-mono text-xs"
            aria-label={`${label} jump column`}
          />
          <button
            type="submit"
            className="h-6 rounded bg-[var(--brand-forest)] px-2 text-[11px] font-semibold text-white"
          >
            Go
          </button>
        </form>
      </div>

      <div
        ref={containerRef}
        onScroll={(e) =>
          setScrollPos({
            top: e.currentTarget.scrollTop,
            left: e.currentTarget.scrollLeft,
          })
        }
        className="relative h-[280px] w-full overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        aria-label={label}
      >
        <div style={{ width: totalW, height: totalH, position: "relative" }}>
          <div
            style={{ width: HEADER_W, height: HEADER_H }}
            className="sticky top-0 left-0 z-30 flex items-center justify-center border-r border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] font-mono text-[10px] font-bold text-[var(--text-secondary)]"
          >
            #
          </div>

          {visibleCols.map((c) => (
            <div
              key={`hc-${c}`}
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

          {visibleRows.map((r) => (
            <div
              key={`hr-${r}`}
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

          {visibleRows.map((r) =>
            visibleCols.map((c) => {
              const val = data[r * n + c];
              return (
                <div
                  key={`d-${r}-${c}`}
                  style={{
                    position: "absolute",
                    top: HEADER_H + r * CELL_H,
                    left: HEADER_W + c * CELL_W,
                    width: CELL_W,
                    height: CELL_H,
                  }}
                  className={cn(
                    "flex items-center justify-end border-r border-b border-[var(--border-subtle)]/60 px-2 font-mono text-xs tabular-nums",
                    getCellStyle(r, c)
                  )}
                >
                  {formatNumber(val, precision, format)}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
