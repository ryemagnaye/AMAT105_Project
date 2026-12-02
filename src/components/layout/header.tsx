"use client";

import React from "react";
import { Github } from "lucide-react";

export function Header() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#"
          className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[var(--brand-forest)] focus-visible:rounded-md"
          aria-label="lu. home"
        >
          <span>
            lu<span className="text-[var(--brand-emerald)]">.</span>
          </span>
          <span className="hidden rounded-full bg-[var(--brand-soft-lime)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-forest)] sm:inline-block">
            ICS · UPLB
          </span>
        </a>

        <nav aria-label="Primary navigation" className="flex items-center gap-2.5 sm:gap-7">
          <a
            href="#calculator"
            className="text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--brand-forest)] sm:text-sm"
          >
            Calculator
          </a>
          <a
            href="#solution"
            className="text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--brand-forest)] sm:text-sm"
          >
            How It Works
          </a>
          <a
            href="#reference"
            className="text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--brand-forest)] sm:text-sm"
          >
            Reference
          </a>
          <a
            href="https://github.com/ryemagnaye/AMAT105_Project"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--brand-forest)] hover:text-[var(--brand-forest)]"
            aria-label="View source on GitHub"
          >
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
