# Initial Diagnostic Audit (`docs/initial-audit.md`)

## 1. Environment Snapshot
- **Project**: `lu-calculator` (`1.0.0`)
- **Node.js**: `v24.16.0`
- **npm**: `11.13.0`
- **Next.js**: `16.4.6` (upgraded from `15.5.29` via `npm audit fix --force`)
- **React / React DOM**: `19.3.1`
- **Tailwind CSS**: `4.3.5` (`@tailwindcss/postcss@4.3.5`)
- **KaTeX**: `0.19.1`
- **Zod**: `4.6.7`
- **Vitest**: `5.1.2`
- **ESLint**: `9.39.5` (with mismatched `eslint-config-next@15.5.29`)
- **XLSX**: `0.18.5`

## 2. Root Causes Identified
1. **Missing `postcss.config.mjs` (Critical Styling Failure)**:
   - Tailwind CSS v4 (`@tailwindcss/postcss`) was installed, and `src/app/globals.css` had `@import "tailwindcss";`, but `postcss.config.mjs` did not exist.
   - Consequently, Next.js never ran PostCSS/Tailwind compilation, leaving the entire UI as unstyled HTML with default serif browser fonts and collapsed matrix grids.
2. **Production Start Failure (`npm run start`)**:
   - `npm run start` failed because `.next/` did not contain a valid production build prior to running `next build`.
3. **Hydration Warning on `<body>`**:
   - Attributes `data-new-gr-c-s-check-loaded`, `data-gr-ext-installed`, `data-gr-ext-go-mode`, `data-gr-aaa-loaded` are injected by the Grammarly browser extension, not by the application. Clean browser contexts without extensions must be used for verification.
4. **Forced `npm audit fix --force` Major Upgrades**:
   - Upgraded `next` (`15 -> 16.4.6`), `katex` (`0.16 -> 0.19.1`), `vitest` (`3 -> 5.1.2`), `zod` (`3 -> 4.6.7`), leaving `eslint-config-next` behind at `15.5.29`.
5. **XLSX High-Severity Vulnerabilities**:
   - `xlsx@0.18.5` has 2 high-severity advisories (`GHSA-4r6h-8v6p-xvw6` Prototype Pollution, `GHSA-5pgg-2g8v-p4x9` ReDoS) with no fix available on the npm registry.
6. **Deprecation Warnings**:
   - `whatwg-encoding@3.1.1` is a transitive **dev-only** dependency from `jsdom@26.1.0` -> `html-encoding-sniffer@4.0.0` (used only by Vitest, not in production).
   - `eslint@9.39.5` is deprecated upstream; `eslint-config-next@15.5.29` is mismatched with `next@16.4.6`.
