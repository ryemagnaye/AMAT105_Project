# Security & Privacy Architecture (`docs/security.md`)

## 1. Client-Side Privacy
- All matrix calculations, Web Worker operations, spreadsheet parsing, PDF text extraction, and image OCR execute locally in the user's browser.
- No user matrices, images, or documents are uploaded to any backend or third-party API.
- **External asset note**: Client-side PDF parsing (`pdfjs-dist`) loads its worker script from `unpkg.com` matching the installed `pdfjs-dist` version, and `tesseract.js` fetches English traineddata on demand only when the user clicks **Recognize Matrix** in the Scan Image tab.

## 2. Untrusted Input Controls
- **Numeric parsing**: Handled by a strict regex-based parser (`src/lib/parsers/number-parser.ts`) without `eval()` or `new Function()`. Rejects `NaN`, `Infinity`, division by zero, and arbitrary expressions.
- **Spreadsheet parsing**: Migrated from `xlsx@0.18.5` (affected by `GHSA-4r6h-8v6p-xvw6` and `GHSA-5pgg-2g8v-p4x9`) to `read-excel-file@9.3.20`. Validates ZIP magic bytes (`50 4B 03 04`), enforces a 15 MB file limit, caps worksheet count (50) and matrix dimensions (1000×1000), and never executes macros or formulas.
- **PDF parsing**: Validates `%PDF-` magic header and 15 MB size limit.
- **XSS prevention**: Imported values are rendered as plain text or controlled React input values; KaTeX runs with `throwOnError: false` on sanitized numeric strings.
