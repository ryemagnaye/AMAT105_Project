# AGENTS.md — Project Instructions for `lu.`

## Project Overview
`lu.` ("Break it down. Solve it simply.") is a production-ready, single-page LU Decomposition Calculator built with Next.js (App Router), TypeScript (strict mode), Tailwind CSS, and browser-based numerical computation.

## Mathematical Accuracy & Source of Truth
- Primary academic reference: **Institute of Computer Science, UPLB — Numerical and Symbolic Computation (LU Decomposition)**.
- Default algorithm: **Forward Gaussian Elimination without pivoting** (`A = LU`), where `L` is unit lower triangular and `U` is upper triangular.
- Preserve zero-pivot stopping behavior in the default without-pivoting mode; never silently swap rows.
- Provide **Partial Pivoting** (`PA = LU`) as a clearly labeled alternative method.
- Use 0-based indexing internally in TypeScript and 1-based indexing in all mathematical displays.
- Never round intermediate calculations; use full `Float64Array` (IEEE 754 double precision) internally and round only for display/export.
- Never use `eval()` or `new Function()` for input parsing.

## Architecture & File Organization
- Keep numerical computation (`src/lib/math/`, `src/lib/solution/`) completely independent from React UI components (`src/features/`, `src/components/`).
- Use contiguous row-major `Float64Array` storage for matrices (`MatrixStorage`).
- Run expensive computations (decomposition, verification, large exports) in Web Workers (`src/workers/`).
- Lazy-load heavy client-side libraries (`tesseract.js`, `pdfjs-dist`, `xlsx`).
- Avoid arbitrary fixed dimension caps like `20 × 20`; support dynamic `n × n` including `100 × 100` and larger when device resources permit.

## Design System
- Palette: Forest Green (`#083C2F`), Deep Green (`#052E24`), Emerald (`#166534`), Lime (`#D9F76B`), Soft Lime (`#EFFAC9`), Off-white (`#F8FAF7`), White (`#FFFFFF`), Charcoal (`#14221B`), Muted Green (`#64756B`), Border (`#E2E8E1`).
- Use semantic CSS variables defined in `src/app/globals.css`.
- Maintain WCAG 2.2 AA contrast, keyboard navigation, and 44px minimum touch targets on mobile.

## Testing & Quality
- Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` before declaring work complete.
- Never claim a feature or benchmark passes without actually running it.
