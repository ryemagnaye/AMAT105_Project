import React from "react";

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="text-base font-extrabold tracking-tight text-[var(--brand-forest)]">
            lu<span className="text-[var(--brand-emerald)]">.</span>{" "}
            <span className="ml-2 text-xs font-medium text-[var(--text-secondary)]">
              Break it down. Solve it simply.
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Client-side numerical computation · All matrices and files are processed locally in your browser.
          </p>
        </div>
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Institute of Computer Science, UPLB · Numerical and Symbolic Computation
        </p>
      </div>
    </footer>
  );
}
