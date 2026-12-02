# lu. — Interactive LU Decomposition Calculator

**Break it down. Solve it simply.**

An interactive numerical computation workspace for understanding and solving LU decomposition, built with Next.js (App Router), React, TypeScript, Tailwind CSS, and KaTeX.

---

## Features

- **Standard Algorithm (`A = LU`)**: Implements forward Gaussian elimination without pivoting (based on the Institute of Computer Science, UPLB reference), preserving exact zero-pivot stopping behavior, elimination multipliers, normalized rows, and elementary row operations.
- **Partial Pivoting (`PA = LU`)**: Clearly labeled alternative method with row exchanges, permutation matrix $P$, and sign-adjusted determinant calculation.
- **Dynamic $n \times n$ Dimensions**: Supports arbitrary square matrices including $1 \times 1$, $3 \times 3$, $10 \times 10$, $50 \times 50$, $100 \times 100$, and tested up to $1000 \times 1000$.
- **Multiple Input Methods**:
  - **Manual Input**: Interactive bracketed matrix grid with keyboard navigation (Tab, Enter, Arrow keys), spreadsheet-style multi-cell paste, Undo/Redo, and 2D virtualization for $n > 12$.
  - **Scan Image (OCR)**: Client-side image recognition via lazy-loaded `tesseract.js` with rotation, contrast preprocessing, progress/cancel, and editable preview before import.
  - **Import File**: Local parsing of `TXT`, `CSV`, `TSV`, `JSON`, `XLSX` (with worksheet selection), and `PDF` (with page selection via `pdfjs-dist`).
- **Complete Step-by-Step Mathematical Solution**: Full, Compact, and Summary modes with KaTeX notation, pagination, jump-to-pivot navigation, and deterministic checkpoint replay for intermediate $L$ and $U$ matrices.
- **Determinant & Verification**: Computes $\det(A)$ (with scientific and $\log_{10}|\det|$ fallback on IEEE 754 overflow/underflow) and verifies $\|PA - LU\|$ against scale-aware tolerances.
- **Printing & Exporting**: Independent `@media print` full/compact/results/range PDF printing (splitting wide matrices into column blocks), plus TXT, JSON, CSV, LaTeX, Python (NumPy), R, and MATLAB/Octave exports.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Lucide React
- **Math & Performance**: Contiguous `Float64Array` storage, Web Workers (`src/workers/computation.worker.ts`), checkpointed operation history, 2D virtualized grids, KaTeX
- **File & OCR**: `tesseract.js`, `pdfjs-dist`, `papaparse`, `read-excel-file` (all heavy libraries lazy-loaded; `read-excel-file` replaces `xlsx` to eliminate high-severity SheetJS advisories)
- **Testing**: Vitest 5, React Testing Library, Playwright

---

## Getting Started

Requires **Node.js >= 20.9.0** (tested on Node.js `v24.16.0`).

### Local Development
```bash
npm ci
npm run dev
```

### Production Build & Local Production Server
Always run `npm run build` before `npm run start`:
```bash
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

```bash
npm run dev           # Start development server
npm run typecheck     # Run TypeScript strict type checking
npm run lint          # Run ESLint
npm run test          # Run Vitest unit & integration tests
npm run test:e2e      # Run Playwright end-to-end tests
npm run benchmark     # Run Node.js V8 Float64Array performance benchmark
npm run build         # Build production bundle
```

---

## Performance Benchmark Results

Measured on Windows (Node.js v24.16.0 / V8 `Float64Array`, deterministic diagonally dominant matrices, `npm run benchmark`):

| Dimension | Elimination Ops | Decompose (ms) | Verify (ms) | Verified | Relative Residual |
|---:|---:|---:|---:|---|---|
| 10 × 10 | 45 | 0.86 ms | 0.26 ms | `true` | `8.78e-17` |
| 50 × 50 | 1,225 | 4.44 ms | 2.40 ms | `true` | `2.01e-16` |
| 100 × 100 | 4,950 | 4.95 ms | 17.10 ms | `true` | `2.92e-16` |
| 200 × 200 | 19,900 | 22.95 ms | 16.72 ms | `true` | `3.99e-16` |
| 500 × 500 | 124,750 | 148.50 ms | 170.34 ms | `true` | `6.16e-16` |
| 1000 × 1000 | 499,500 | 780.89 ms | 919.32 ms | `true` | `8.45e-16` |

---

## Known Limitations

- **Floating-Point Precision**: Uses IEEE 754 double precision (`Float64Array`). Extreme ill-conditioned matrices or near-zero pivots can amplify round-off error; approximate fraction display is a continued-fraction representation for readability.
- **OCR Accuracy**: Printed and handwritten matrix OCR via `tesseract.js` is best-effort. Always review and correct the editable preview before importing.
- **PDF Extraction**: Embedded text extraction works on text-based PDFs; scanned PDFs require taking a screenshot of the matrix and using the **Scan Image** tab.
- **Large Matrix Printing**: Printing thousands of expanded intermediate matrices (e.g., $100 \times 100$ Full mode) can exceed browser print memory limits; use **Compact**, **Results Only**, **Selected Pivots**, or **Download TXT/JSON** for large matrices.

---

## Deploying to Vercel

### Option 1: GitHub Integration
1. Push this repository to GitHub.
2. Import the project in the [Vercel Dashboard](https://vercel.com/new).
3. Keep the default Next.js build settings (`npm run build`). No environment variables are required.
4. Click **Deploy**.

### Option 2: Vercel CLI
```bash
npm i -g vercel
vercel
vercel --prod
```

---

## Academic References

- Institute of Computer Science, UPLB — Numerical and Symbolic Computation: LU Decomposition.
- Chapra, S. C., & Canale, R. P. (2021). *Numerical Methods for Engineers* (8th ed.). McGraw-Hill.
