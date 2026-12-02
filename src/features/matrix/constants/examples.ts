export interface MatrixExample {
  id: string;
  name: string;
  category: "academic" | "basic" | "special" | "edge" | "benchmark";
  dimension: number;
  description: string;
  generate: () => string[][];
}

function deterministicPRNG(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function generateDeterministicDiagonallyDominant(n: number, seed = 150): string[][] {
  const rand = deterministicPRNG(seed + n);
  const grid: string[][] = new Array(n);
  for (let r = 0; r < n; r++) {
    const row = new Array<string>(n);
    let offDiagSum = 0;
    for (let c = 0; c < n; c++) {
      if (r !== c) {
        const val = Math.round((rand() * 4 - 2) * 100) / 100;
        row[c] = String(val);
        offDiagSum += Math.abs(val);
      }
    }
    const diag = Math.round((offDiagSum + 1 + rand() * 5) * 100) / 100;
    row[r] = String(diag);
    grid[r] = row;
  }
  return grid;
}

export function generateRandomMatrixStrings(
  n: number,
  options: {
    min: number;
    max: number;
    mode: "integer" | "decimal";
    diagonallyDominant: boolean;
  }
): string[][] {
  const { min, max, mode, diagonallyDominant } = options;
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const grid: string[][] = new Array(n);

  for (let r = 0; r < n; r++) {
    const row = new Array<string>(n);
    let offDiagSum = 0;
    for (let c = 0; c < n; c++) {
      const raw = lo + Math.random() * (hi - lo);
      const val = mode === "integer" ? Math.round(raw) : Math.round(raw * 100) / 100;
      row[c] = String(val);
      if (r !== c) offDiagSum += Math.abs(val);
    }
    if (diagonallyDominant) {
      const bump = mode === "integer" ? Math.ceil(offDiagSum) + 1 : Math.round((offDiagSum + 1) * 100) / 100;
      row[r] = String(bump);
    }
    grid[r] = row;
  }
  return grid;
}

export const MATRIX_EXAMPLES: MatrixExample[] = [
  {
    id: "ics-uplb",
    name: "ICS UPLB Worked Example (3×3)",
    category: "academic",
    dimension: 3,
    description: "Worked example from Institute of Computer Science, UPLB (det = 210.353).",
    generate: () => [
      ["3", "-0.1", "-0.2"],
      ["0.1", "7", "-0.3"],
      ["0.3", "-0.2", "10"],
    ],
  },
  {
    id: "simple-2x2",
    name: "Simple 2×2 Matrix",
    category: "basic",
    dimension: 2,
    description: "Clean integer 2×2 matrix for quick verification.",
    generate: () => [
      ["4", "3"],
      ["6", "3"],
    ],
  },
  {
    id: "simple-3x3",
    name: "Simple 3×3 Matrix",
    category: "basic",
    dimension: 3,
    description: "Integer 3×3 matrix with exact rational multipliers.",
    generate: () => [
      ["2", "-1", "-2"],
      ["-4", "6", "3"],
      ["-4", "-2", "8"],
    ],
  },
  {
    id: "simple-4x4",
    name: "4×4 Matrix",
    category: "basic",
    dimension: 4,
    description: "Standard 4×4 system for multi-stage forward elimination.",
    generate: () => [
      ["4", "1", "2", "-1"],
      ["2", "5", "1", "3"],
      ["1", "2", "6", "-2"],
      ["-1", "1", "2", "7"],
    ],
  },
  {
    id: "identity-3x3",
    name: "Identity Matrix (3×3)",
    category: "special",
    dimension: 3,
    description: "Unit diagonal matrix where L = I, U = I, det = 1.",
    generate: () => [
      ["1", "0", "0"],
      ["0", "1", "0"],
      ["0", "0", "1"],
    ],
  },
  {
    id: "diagonal-3x3",
    name: "Diagonal Matrix (3×3)",
    category: "special",
    dimension: 3,
    description: "Diagonal matrix with zero multipliers.",
    generate: () => [
      ["5", "0", "0"],
      ["0", "-3", "0"],
      ["0", "0", "2.5"],
    ],
  },
  {
    id: "upper-triangular-3x3",
    name: "Upper Triangular (3×3)",
    category: "special",
    dimension: 3,
    description: "Already in upper triangular form (L = I).",
    generate: () => [
      ["2", "4", "-1"],
      ["0", "5", "3"],
      ["0", "0", "-4"],
    ],
  },
  {
    id: "lower-triangular-3x3",
    name: "Lower Triangular (3×3)",
    category: "special",
    dimension: 3,
    description: "Lower triangular input matrix.",
    generate: () => [
      ["2", "0", "0"],
      ["6", "3", "0"],
      ["-4", "9", "5"],
    ],
  },
  {
    id: "fractional-3x3",
    name: "Fractional Input (3×3)",
    category: "special",
    dimension: 3,
    description: "Demonstrates exact fraction parsing (1/3, -5/2, etc.).",
    generate: () => [
      ["1/2", "1/3", "1/4"],
      ["1/3", "1/4", "1/5"],
      ["1/4", "1/5", "1/6"],
    ],
  },
  {
    id: "singular-2x2",
    name: "Singular Matrix (2×2)",
    category: "edge",
    dimension: 2,
    description: "Linearly dependent rows (det = 0).",
    generate: () => [
      ["1", "2"],
      ["2", "4"],
    ],
  },
  {
    id: "pivoting-required-2x2",
    name: "Zero Pivot / Partial Pivoting (2×2)",
    category: "edge",
    dimension: 2,
    description: "Stops on zero pivot without pivoting; succeeds with Partial Pivoting (det = -2).",
    generate: () => [
      ["0", "2"],
      ["1", "3"],
    ],
  },
  {
    id: "near-zero-pivot-2x2",
    name: "Near-Zero Pivot (2×2)",
    category: "edge",
    dimension: 2,
    description: "Demonstrates round-off amplification with tiny pivot 1e-14.",
    generate: () => [
      ["1e-14", "1"],
      ["1", "1"],
    ],
  },
  {
    id: "benchmark-10",
    name: "10×10 Diagonally Dominant",
    category: "benchmark",
    dimension: 10,
    description: "Deterministic 10×10 matrix (45 elimination operations).",
    generate: () => generateDeterministicDiagonallyDominant(10, 150),
  },
  {
    id: "benchmark-50",
    name: "50×50 Diagonally Dominant",
    category: "benchmark",
    dimension: 50,
    description: "Deterministic 50×50 matrix (1,225 elimination operations).",
    generate: () => generateDeterministicDiagonallyDominant(50, 150),
  },
  {
    id: "benchmark-100",
    name: "100×100 Diagonally Dominant",
    category: "benchmark",
    dimension: 100,
    description: "Deterministic 100×100 matrix (4,950 elimination operations).",
    generate: () => generateDeterministicDiagonallyDominant(100, 150),
  },
];
