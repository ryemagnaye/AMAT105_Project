import { parseTextMatrix, type MatrixParseResult } from "../parsers/matrix-parser";

/**
 * Post-processes raw OCR text to fix common character confusions in numeric matrices
 * (e.g. 'O' -> '0', 'l'/'I' -> '1', Unicode minus -> '-') while preserving fractions/decimals.
 */
export function cleanOCRMatrixText(rawText: string): string {
  return rawText
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/[|¦\[\]\(\)\{\}]/g, " ")
    .replace(/(?<![a-zA-Z])[Oo](?![a-zA-Z])/g, "0")
    .replace(/(?<![a-zA-Z])[Il](?![a-zA-Z])/g, "1")
    .replace(/([0-9])\s*\.\s*([0-9])/g, "$1.$2")
    .replace(/-\s+([0-9])/g, "-$1")
    .trim();
}

export function extractMatrixFromOCRText(rawText: string): {
  cleanedText: string;
  parsed: MatrixParseResult;
} {
  const cleanedText = cleanOCRMatrixText(rawText);
  const parsed = parseTextMatrix(cleanedText);
  return { cleanedText, parsed };
}
