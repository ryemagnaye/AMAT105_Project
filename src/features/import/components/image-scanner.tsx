"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, RotateCw, Upload, XCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import { extractMatrixFromOCRText } from "@/lib/ocr/matrix-extractor";
import { parseMatrixNumber } from "@/lib/parsers/number-parser";

interface ImageScannerProps {
  onImportMatrix: (grid: string[][], n: number) => void;
}

export function ImageScanner({ onImportMatrix }: ImageScannerProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [highContrast, setHighContrast] = useState(true);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string>("");
  const [rawText, setRawText] = useState<string>("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [previewGrid, setPreviewGrid] = useState<string[][] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (PNG, JPG, JPEG, or WEBP).");
      return;
    }
    setErrorMsg(null);
    setPreviewGrid(null);
    setRawText("");
    setConfidence(null);
    setRotation(0);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
  }, []);

  const handlePasteImage = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            handleFile(file);
            return;
          }
        }
      }
    },
    [handleFile]
  );

  const preprocessToCanvas = async (src: string, deg: number, contrast: boolean): Promise<HTMLCanvasElement> => {
    const img = new Image();
    img.src = src;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load image for preprocessing."));
    });

    const rad = (deg * Math.PI) / 180;
    const swapDims = deg % 180 !== 0;
    const w = swapDims ? img.height : img.width;
    const h = swapDims ? img.width : img.height;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(rad);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);

    if (contrast) {
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const boosted = lum < 145 ? Math.max(0, lum * 0.6) : Math.min(255, lum * 1.15);
        d[i] = d[i + 1] = d[i + 2] = boosted;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    return canvas;
  };

  const runOCR = async () => {
    if (!imageUrl) return;
    cancelledRef.current = false;
    setErrorMsg(null);
    setOcrProgress(0);
    setOcrStatus("Loading OCR engine...");

    try {
      const canvas = await preprocessToCanvas(imageUrl, rotation, highContrast);
      if (cancelledRef.current) return;

      const Tesseract = await import("tesseract.js");
      if (cancelledRef.current) return;

      const worker = await Tesseract.createWorker("eng", 1, {
        logger: (m: { status: string; progress: number }) => {
          if (cancelledRef.current) return;
          setOcrStatus(m.status);
          if (typeof m.progress === "number") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });

      if (cancelledRef.current) {
        await worker.terminate();
        return;
      }

      const { data } = await worker.recognize(canvas);
      await worker.terminate();

      if (cancelledRef.current) return;

      setRawText(data.text);
      setConfidence(typeof data.confidence === "number" ? Math.round(data.confidence) : null);

      const { parsed } = extractMatrixFromOCRText(data.text);
      if (parsed.rawGrid.length > 0) {
        const size = Math.max(parsed.rows, parsed.cols);
        const normalized: string[][] = Array.from({ length: size }, (_, r) =>
          Array.from({ length: size }, (_, c) => parsed.rawGrid[r]?.[c] ?? "0")
        );
        setPreviewGrid(normalized);
        if (!parsed.valid) {
          setErrorMsg(
            `Detected ${parsed.rows}×${parsed.cols} grid with some warnings. Please review and edit cells below before importing.`
          );
        }
      } else {
        setErrorMsg("No matrix numbers could be extracted. Try rotating or cropping the image.");
      }
    } catch (err) {
      if (!cancelledRef.current) {
        setErrorMsg(err instanceof Error ? err.message : "OCR recognition failed.");
      }
    } finally {
      setOcrProgress(null);
      setOcrStatus("");
    }
  };

  const cancelOCR = () => {
    cancelledRef.current = true;
    setOcrProgress(null);
    setOcrStatus("");
  };

  return (
    <div className="space-y-4" onPaste={handlePasteImage}>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] p-6 text-center transition-colors hover:border-[var(--brand-forest)]"
      >
        <ImagePlus className="h-8 w-8 text-[var(--brand-emerald)]" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
          Drop a matrix image, paste from clipboard (Ctrl+V), or browse
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Supports PNG, JPG, JPEG, WEBP · Best-effort printed &amp; handwritten recognition · Processed locally
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--brand-forest)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Choose Image
          </button>

          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-forest)]">
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Camera Capture
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
      </div>

      {imageUrl && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Image Preview &amp; Preprocessing
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="inline-flex h-8 items-center gap-1 rounded border border-[var(--border-subtle)] bg-white px-2.5 text-xs font-medium"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Rotate ({rotation}°)
              </button>
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={highContrast}
                  onChange={(e) => setHighContrast(e.target.checked)}
                />
                Enhance contrast
              </label>
              {ocrProgress === null ? (
                <button
                  type="button"
                  onClick={runOCR}
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-[var(--brand-forest)] px-3 text-xs font-semibold text-white hover:bg-[var(--bg-dark)]"
                >
                  Recognize Matrix
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cancelOCR}
                  className="inline-flex h-8 items-center gap-1 rounded bg-[var(--status-error)] px-3 text-xs font-semibold text-white"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="flex max-h-56 justify-center overflow-hidden rounded border border-[var(--border-subtle)] bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Uploaded matrix preview"
              style={{ transform: `rotate(${rotation}deg)` }}
              className="max-h-48 object-contain transition-transform"
            />
          </div>

          {ocrProgress !== null && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  {ocrStatus || "Recognizing..."}
                </span>
                <span className="font-mono">{ocrProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                <div
                  className="h-full bg-[var(--brand-forest)] transition-all"
                  style={{ width: `${ocrProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-[var(--status-warning)]/40 bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--text-primary)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {previewGrid && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                Review &amp; Edit Recognized Matrix ({previewGrid.length}×{previewGrid.length})
              </h4>
              {confidence !== null && (
                <p className="text-[11px] text-[var(--text-secondary)]">
                  OCR Confidence: {confidence}% · Verify every entry before importing.
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewGrid(null)}
                className="h-8 rounded border border-[var(--border-subtle)] px-3 text-xs font-medium"
              >
                Discard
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

          {rawText && (
            <details className="text-xs">
              <summary className="cursor-pointer font-medium text-[var(--text-secondary)]">
                Raw recognized text
              </summary>
              <pre className="mt-1 max-h-24 overflow-auto rounded bg-[var(--bg-page)] p-2 font-mono text-[11px]">
                {rawText}
              </pre>
            </details>
          )}

          <div className="overflow-x-auto">
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${previewGrid.length}, minmax(64px, 80px))` }}
            >
              {previewGrid.map((row, r) =>
                row.map((val, c) => {
                  const ok = parseMatrixNumber(val).valid;
                  return (
                    <input
                      key={`ocr-${r}-${c}`}
                      type="text"
                      value={val}
                      onChange={(e) => {
                        const next = previewGrid.map((rr, ri) =>
                          ri === r ? rr.map((cc, ci) => (ci === c ? e.target.value : cc)) : rr
                        );
                        setPreviewGrid(next);
                      }}
                      className={`h-9 rounded border px-1.5 text-center font-mono text-xs ${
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
        </div>
      )}
    </div>
  );
}
