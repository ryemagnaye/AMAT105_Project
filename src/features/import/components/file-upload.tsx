"use client";

import React, { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, FileText, Upload } from "lucide-react";
import { parseTextMatrix } from "@/lib/parsers/matrix-parser";
import { parseMatrixNumber } from "@/lib/parsers/number-parser";

interface FileUploadProps {
  onImportMatrix: (grid: string[][], n: number) => void;
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB safeguard

export function FileUpload({ onImportMatrix }: FileUploadProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fileMeta, setFileMeta] = useState<{ name: string; type: string; size: number } | null>(null);
  const [sheetsData, setSheetsData] = useState<Array<{ sheet: string; data: unknown[][] }>>([]);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");

  const [pdfPageCount, setPdfPageCount] = useState<number>(0);
  const [selectedPdfPage, setSelectedPdfPage] = useState<number>(1);
  const [pdfDocRef, setPdfDocRef] = useState<unknown>(null);

  const [previewGrid, setPreviewGrid] = useState<string[][] | null>(null);
  const [validationMessages, setValidationMessages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const load2DPreview = (rawRows: string[][], errors: string[] = []) => {
    const validRows = rawRows.filter((r) => r.some((cell) => cell.trim() !== ""));
    if (validRows.length === 0) {
      setValidationMessages(["No numeric matrix data found in file."]);
      setPreviewGrid(null);
      return;
    }
    const rows = validRows.length;
    const cols = Math.max(...validRows.map((r) => r.length));
    const n = Math.max(rows, cols);
    const msgs = [...errors];
    if (rows !== cols) {
      msgs.push(`Detected ${rows}×${cols} rectangular data; padded with 0s to ${n}×${n} square matrix for review.`);
    }
    const squared: string[][] = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => validRows[r]?.[c] ?? "0")
    );
    setPreviewGrid(squared);
    setValidationMessages(msgs);
  };

  const handleXlsxSheet = (sheets: Array<{ sheet: string; data: unknown[][] }>, sheetName: string) => {
    const found = sheets.find((s) => s.sheet === sheetName);
    if (!found) return;
    if (found.data.length > 1000) {
      setValidationMessages(["Worksheet exceeds the 1000-row browser matrix safeguard."]);
      setPreviewGrid(null);
      return;
    }
    const stringRows = found.data.map((row) =>
      row.slice(0, 1000).map((cell) => (cell === null || cell === undefined ? "" : String(cell).trim()))
    );
    load2DPreview(stringRows);
  };

  const handlePdfPage = async (doc: unknown, pageNum: number) => {
    const pdf = doc as { getPage: (p: number) => Promise<{ getTextContent: () => Promise<{ items: Array<{ str?: string; hasEOL?: boolean }> }> }> };
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if (item.str) text += item.str + (item.hasEOL ? "\n" : " ");
    }
    const parsed = parseTextMatrix(text);
    if (parsed.rawGrid.length > 0) {
      load2DPreview(parsed.rawGrid, parsed.errors);
    } else {
      setPreviewGrid(null);
      setValidationMessages([
        `No structured numeric matrix text found on page ${pageNum}. If this is a scanned PDF, take a screenshot of the matrix and use the Scan Image tab.`,
      ]);
    }
  };

  const processFile = async (file: File) => {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setValidationMessages([`File exceeds the ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB browser processing limit.`]);
      return;
    }

    setLoading(true);
    setValidationMessages([]);
    setPreviewGrid(null);
    setSheetNames([]);
    setPdfPageCount(0);
    setFileMeta({ name: file.name, type: file.type || file.name.split(".").pop() || "unknown", size: file.size });

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

    try {
      if (ext === "txt" || ext === "tsv") {
        const text = await file.text();
        const parsed = parseTextMatrix(text);
        load2DPreview(parsed.rawGrid, parsed.errors);
      } else if (ext === "csv") {
        const text = await file.text();
        const Papa = (await import("papaparse")).default;
        const result = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true });
        load2DPreview(result.data.map((r) => r.map((c) => String(c).trim())));
      } else if (ext === "json") {
        const text = await file.text();
        const json = JSON.parse(text);
        const arr = Array.isArray(json) ? json : json?.matrix ?? json?.A ?? json?.data;
        if (!Array.isArray(arr) || !Array.isArray(arr[0])) {
          setValidationMessages(["JSON must be a 2D array or an object with a `matrix`, `A`, or `data` 2D array."]);
        } else {
          load2DPreview(arr.map((r: unknown[]) => r.map((c) => String(c))));
        }
      } else if (ext === "xlsx") {
        const buf = await file.arrayBuffer();
        const header = new Uint8Array(buf.slice(0, 4));
        const isZip = header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
        if (!isZip) {
          setValidationMessages(["Invalid XLSX file signature. Expected a valid Office Open XML (.xlsx) archive."]);
          return;
        }
        const { default: readXlsxFile } = await import("read-excel-file/browser");
        const sheets = await readXlsxFile(buf);
        const limitedSheets = sheets.slice(0, 50);
        setSheetsData(limitedSheets);
        const names = limitedSheets.map((s) => s.sheet);
        setSheetNames(names);
        if (names.length > 0) {
          setSelectedSheet(names[0]);
          handleXlsxSheet(limitedSheets, names[0]);
        } else {
          setValidationMessages(["No worksheets found in the uploaded XLSX file."]);
        }
      } else if (ext === "pdf") {
        const buf = await file.arrayBuffer();
        const sig = new TextDecoder().decode(buf.slice(0, 5));
        if (sig !== "%PDF-") {
          setValidationMessages(["Invalid PDF file signature."]);
          return;
        }
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        setPdfDocRef(doc);
        setPdfPageCount(doc.numPages);
        setSelectedPdfPage(1);
        await handlePdfPage(doc, 1);
      } else {
        setValidationMessages([`Unsupported file format ".${ext}". Supported: TXT, CSV, TSV, JSON, XLSX, PDF.`]);
      }
    } catch (err) {
      setValidationMessages([err instanceof Error ? err.message : "Failed to parse file."]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) processFile(f);
        }}
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] p-6 text-center transition-colors hover:border-[var(--brand-forest)]"
      >
        <FileSpreadsheet className="h-8 w-8 text-[var(--brand-emerald)]" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
          Drop a matrix file or browse from your device
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Supports TXT, CSV, TSV, JSON, XLSX, and PDF (up to 15 MB · processed locally)
        </p>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-forest)] px-4 text-xs font-semibold text-white hover:bg-[var(--bg-dark)] disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {loading ? "Processing..." : "Select File"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.csv,.tsv,.json,.xlsx,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) processFile(f);
            e.target.value = "";
          }}
        />
      </div>

      {fileMeta && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--brand-forest)]" aria-hidden="true" />
            <span className="font-semibold">{fileMeta.name}</span>
            <span className="text-[var(--text-secondary)]">
              ({(fileMeta.size / 1024).toFixed(1)} KB)
            </span>
          </div>

          {sheetNames.length > 0 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="xlsx-sheet-select" className="text-[var(--text-secondary)]">
                Worksheet:
              </label>
              <select
                id="xlsx-sheet-select"
                value={selectedSheet}
                onChange={(e) => {
                  setSelectedSheet(e.target.value);
                  handleXlsxSheet(sheetsData, e.target.value);
                }}
                className="h-7 rounded border border-[var(--border-subtle)] bg-white px-2 text-xs"
              >
                {sheetNames.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          {pdfPageCount > 0 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="pdf-page-select" className="text-[var(--text-secondary)]">
                PDF Page:
              </label>
              <select
                id="pdf-page-select"
                value={selectedPdfPage}
                onChange={(e) => {
                  const p = Number(e.target.value);
                  setSelectedPdfPage(p);
                  handlePdfPage(pdfDocRef, p);
                }}
                className="h-7 rounded border border-[var(--border-subtle)] bg-white px-2 text-xs"
              >
                {Array.from({ length: pdfPageCount }, (_, i) => i + 1).map((p) => (
                  <option key={p} value={p}>
                    Page {p} of {pdfPageCount}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {validationMessages.length > 0 && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-[var(--status-warning)]/40 bg-[var(--status-warning-bg)] p-3 text-xs">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
          <ul className="list-disc pl-4 space-y-0.5">
            {validationMessages.map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {previewGrid && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
              Import Preview ({previewGrid.length}×{previewGrid.length})
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewGrid(null)}
                className="h-8 rounded border border-[var(--border-subtle)] px-3 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onImportMatrix(previewGrid, previewGrid.length);
                  setPreviewGrid(null);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[var(--brand-forest)] px-3 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Confirm Import
              </button>
            </div>
          </div>

          {previewGrid.length <= 12 ? (
            <div className="overflow-x-auto">
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${previewGrid.length}, minmax(60px, 76px))` }}
              >
                {previewGrid.map((row, r) =>
                  row.map((val, c) => {
                    const ok = parseMatrixNumber(val).valid;
                    return (
                      <input
                        key={`imp-${r}-${c}`}
                        type="text"
                        value={val}
                        onChange={(e) => {
                          const next = previewGrid.map((rr, ri) =>
                            ri === r ? rr.map((cc, ci) => (ci === c ? e.target.value : cc)) : rr
                          );
                          setPreviewGrid(next);
                        }}
                        className={`h-8 rounded border px-1.5 text-center font-mono text-xs ${
                          ok
                            ? "border-[var(--border-subtle)] bg-[var(--bg-page)]"
                            : "border-[var(--status-error)] bg-[var(--status-error-bg)]"
                        }`}
                      />
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Large {previewGrid.length}×{previewGrid.length} matrix ready to import into the virtualized editor.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
