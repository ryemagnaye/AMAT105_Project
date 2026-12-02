import { parseMatrixNumber } from "./number-parser";

export interface MatrixParseResult {
  valid: boolean;
  n: number;
  rows: number;
  cols: number;
  rawGrid: string[][];
  data: Float64Array;
  errors: string[];
}

/**
 * Parses pasted text, TXT, CSV, or TSV content into a square matrix.
 * Supports values separated by spaces, tabs, commas, semicolons, and line breaks.
 * Strips optional outer brackets like [ [1, 2], [3, 4] ] or MATLAB-style [1 2; 3 4].
 */
export function parseTextMatrix(text: string): MatrixParseResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      valid: false,
      n: 0,
      rows: 0,
      cols: 0,
      rawGrid: [],
      data: new Float64Array(0),
      errors: ["Input text is empty."],
    };
  }

  // Handle semicolon-separated single-line MATLAB style: "[1 2; 3 4]"
  let normalizedText = trimmed;
  if (!normalizedText.includes("\n") && normalizedText.includes(";")) {
    normalizedText = normalizedText.replace(/;/g, "\n");
  }

  const lines = normalizedText
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^[\[\(\{]+/, "")
        .replace(/[\]\)\}]+,?$/, "")
        .trim()
    )
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return {
      valid: false,
      n: 0,
      rows: 0,
      cols: 0,
      rawGrid: [],
      data: new Float64Array(0),
      errors: ["No matrix rows found in input."],
    };
  }

  const rawGrid: string[][] = lines.map((line) => {
    // If tab-separated, split by tab; else if comma-separated, split by comma; else whitespace
    if (line.includes("\t")) {
      return line.split("\t").map((s) => s.trim()).filter((s) => s.length > 0);
    }
    if (line.includes(",")) {
      return line.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
    }
    return line.split(/\s+/).map((s) => s.trim()).filter((s) => s.length > 0);
  });

  const rows = rawGrid.length;
  const cols = rawGrid[0]?.length ?? 0;
  const errors: string[] = [];

  for (let r = 0; r < rows; r++) {
    if (rawGrid[r].length !== cols) {
      errors.push(
        `Inconsistent row length: row 1 has ${cols} entries, but row ${r + 1} has ${rawGrid[r].length}.`
      );
    }
  }

  if (rows !== cols) {
    errors.push(`Matrix must be square (n × n), but detected ${rows} rows × ${cols} columns.`);
  }

  const n = rows;
  const data = new Float64Array(rows * cols);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < rawGrid[r].length; c++) {
      const parsed = parseMatrixNumber(rawGrid[r][c]);
      if (!parsed.valid) {
        errors.push(`Row ${r + 1}, Col ${c + 1}: ${parsed.error}`);
      } else if (c < cols) {
        data[r * cols + c] = parsed.value;
      }
    }
  }

  return {
    valid: errors.length === 0 && rows > 0 && rows === cols,
    n: rows === cols ? n : Math.max(rows, cols),
    rows,
    cols,
    rawGrid,
    data,
    errors,
  };
}
