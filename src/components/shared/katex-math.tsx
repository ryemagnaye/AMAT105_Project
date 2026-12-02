"use client";

import React, { useMemo } from "react";
import katex from "katex";

interface KatexMathProps {
  math: string;
  displayMode?: boolean;
  className?: string;
}

export function KatexMath({ math, displayMode = false, className = "" }: KatexMathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return math;
    }
  }, [math, displayMode]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
