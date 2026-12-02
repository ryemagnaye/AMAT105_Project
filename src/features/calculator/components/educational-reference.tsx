"use client";

import React, { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";

const TOPICS = [
  {
    title: "What LU Decomposition Is",
    body: "LU decomposition factors a square n × n matrix A into the product of a unit lower triangular matrix L and an upper triangular matrix U such that A = LU (or PA = LU with row permutations). This separates the elimination phase from back/forward substitution, making repeated solves and determinant evaluation efficient.",
  },
  {
    title: "Structure of L and U",
    body: "L is a lower triangular matrix with 1s along its main diagonal and elimination multipliers below the diagonal (all entries above the diagonal are 0). U is an upper triangular matrix containing the pivot elements on its diagonal and 0s below the diagonal.",
  },
  {
    title: "Forward Elimination & Pivot Elements",
    body: "Starting from U = A and L = I, forward elimination processes each pivot column i = 1, ..., n − 1. The diagonal entry U[i, i] is the pivot element. In the default forward elimination method without pivoting, if U[i, i] = 0, elimination stops immediately because division by zero is undefined.",
  },
  {
    title: "Elimination Multipliers & Normalized Rows",
    body: "For each target row j > i, the elimination multiplier is l[j, i] = U[j, i] / U[i, i]. The normalized row is computed as Multiplier × Pivot Row (l[j, i] × R_i), and the elementary row operation R_j ← R_j − Normalized Row zeros out U[j, i]. The multiplier is stored in L[j, i].",
  },
  {
    title: "Determinant Evaluation & Verification",
    body: "Since det(L) = 1 (product of unit diagonal entries), det(A) = det(L) × det(U) = ∏ U[i, i]. When partial pivoting performs s row exchanges, det(A) = (−1)^s × ∏ U[i, i]. Verification checks that the residual ||PA − LU|| is within a scale-aware floating-point tolerance.",
  },
  {
    title: "Zero Pivots, Partial Pivoting & Round-off Errors",
    body: "A zero pivot in A = LU does not necessarily mean A is singular—it may simply require a row exchange. Partial pivoting (PA = LU) selects the largest |U[r, i]| in column i for r ≥ i, avoiding zero pivots when possible and reducing round-off amplification from near-zero pivots. Singular matrices have det(A) = 0; some singular matrices still admit an LU factorization with a zero on the diagonal of U.",
  },
  {
    title: "Large Matrix Computational Complexity",
    body: "Dense LU decomposition requires O(n³) floating-point operations (specifically n(n−1)/2 elimination row operations, e.g., 4,950 for 100 × 100) and O(n²) memory. This workspace uses contiguous Float64Array storage, Web Workers, compact operation histories with checkpoints, and virtualized grids to keep the UI responsive.",
  },
];

export function EducationalReference() {
  const [open, setOpen] = useState(false);

  return (
    <section id="reference" className="no-print mt-12 scroll-mt-20">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="reference-content"
          className="flex w-full items-center justify-between px-6 py-5 text-left transition-colors hover:bg-[var(--bg-surface-muted)]/60"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand-soft-lime)] text-[var(--brand-forest)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Understanding LU Decomposition
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Academic reference: Institute of Computer Science, UPLB &amp; Chapra and Canale (2021)
              </p>
            </div>
          </div>
          {open ? (
            <ChevronUp className="h-5 w-5 text-[var(--text-secondary)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 text-[var(--text-secondary)]" aria-hidden="true" />
          )}
        </button>

        {open && (
          <div
            id="reference-content"
            className="border-t border-[var(--border-subtle)] px-6 py-6"
          >
            <div className="grid gap-6 md:grid-cols-2">
              {TOPICS.map((topic) => (
                <div key={topic.title} className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[var(--brand-forest)]">{topic.title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {topic.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-forest)]">
                Academic References
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--text-secondary)]">
                <li>
                  Institute of Computer Science, UPLB — Numerical and Symbolic Computation: LU Decomposition.
                </li>
                <li>
                  Chapra, S. C., &amp; Canale, R. P. (2021). <em>Numerical Methods for Engineers</em> (8th ed.). McGraw-Hill.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
