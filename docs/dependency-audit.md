# Dependency Audit & Remediation Report (`docs/dependency-audit.md`)

## 1. Before & After Dependency Comparison

| Package | Initial | After `audit fix --force` | Final Selected | Notes |
|---|---|---|---|---|
| `next` | `15.2.4` | `16.4.6` | `^16.4.6` | Retained Next.js 16 with explicit `--webpack` bundler flag for `pdfjs-dist` compatibility |
| `eslint-config-next` | `15.2.4` | `15.5.29` | `^16.4.6` | Aligned with Next.js 16; migrated `eslint.config.mjs` to native flat config |
| `katex` | `0.16.21` | `0.19.1` | `^0.19.1` | Verified compatible with CSS import & `KatexMath` renderer |
| `zod` | `3.24.2` | `4.6.7` | `^4.6.7` | Retained |
| `vitest` | `3.0.7` | `5.1.2` | `^5.1.2` | Updated `tests/setup.ts` to `@testing-library/jest-dom/vitest` |
| `xlsx` | `0.18.5` | `0.18.5` (vulnerable) | **Removed** | Had 2 high-severity advisories (`GHSA-4r6h-8v6p-xvw6`, `GHSA-5pgg-2g8v-p4x9`) |
| `read-excel-file` | — | — | `^9.3.20` | **Added** secure browser-native XLSX parser (`fflate` + `saxen`) |
| `@tailwindcss/postcss` | `4.0.9` | `4.3.5` | `^4.0.9` (`4.3.5`) | Created missing `postcss.config.mjs` to activate Tailwind CSS v4 |

## 2. Audit Results
- **Initial `npm audit`**: 8 vulnerabilities (including `xlsx` high-severity advisories).
- **After `npm audit fix --force`**: 1 high-severity vulnerability (`xlsx@0.18.5`).
- **Final `npm audit`**: **0 vulnerabilities** (`found 0 vulnerabilities`).
- **Final `npm audit --omit=dev`**: **0 vulnerabilities** (`found 0 vulnerabilities`).

## 3. Deprecation Warnings Investigated
- `whatwg-encoding@3.1.1`: Transitive **dev-only** dependency via `jsdom@26.1.0` -> `html-encoding-sniffer@4.0.0` (used only by Vitest's test environment, not bundled into production).
- `eslint@9.39.5`: Required by `eslint-config-next@16.4.6` (`>=9.0.0`); dev-only.
