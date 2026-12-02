import { describe, expect, it } from "vitest";
import { parseMatrixNumber } from "@/lib/parsers/number-parser";
import { parseTextMatrix } from "@/lib/parsers/matrix-parser";

describe("Number Parser", () => {
  it("parses integers, decimals, fractions, scientific notation, and unicode minus", () => {
    expect(parseMatrixNumber("42")).toEqual({ valid: true, value: 42 });
    expect(parseMatrixNumber("-0.125")).toEqual({ valid: true, value: -0.125 });
    expect(parseMatrixNumber("−3.5")).toEqual({ valid: true, value: -3.5 });
    expect(parseMatrixNumber("1/3").value).toBeCloseTo(1 / 3, 15);
    expect(parseMatrixNumber("-5/2").value).toBe(-2.5);
    expect(parseMatrixNumber("1e-6").value).toBe(1e-6);
    expect(parseMatrixNumber("2.5e+8").value).toBe(2.5e8);
  });

  it("rejects division by zero, Infinity, NaN, and invalid expressions", () => {
    expect(parseMatrixNumber("1/0").valid).toBe(false);
    expect(parseMatrixNumber("NaN").valid).toBe(false);
    expect(parseMatrixNumber("Infinity").valid).toBe(false);
    expect(parseMatrixNumber("2+3").valid).toBe(false);
    expect(parseMatrixNumber("abc").valid).toBe(false);
    expect(parseMatrixNumber("").valid).toBe(false);
  });
});

describe("Text Matrix Parser", () => {
  it("parses space, comma, tab, and bracketed matrices", () => {
    const res1 = parseTextMatrix("1 2\n3 4");
    expect(res1.valid).toBe(true);
    expect(res1.n).toBe(2);
    expect(Array.from(res1.data)).toEqual([1, 2, 3, 4]);

    const res2 = parseTextMatrix("1, 2, 3\n4, 5, 6\n7, 8, 9");
    expect(res2.valid).toBe(true);
    expect(res2.n).toBe(3);

    const res3 = parseTextMatrix("[1 2; 3 4]");
    expect(res3.valid).toBe(true);
    expect(res3.n).toBe(2);
  });

  it("rejects non-square and inconsistent matrices", () => {
    expect(parseTextMatrix("1 2 3\n4 5 6").valid).toBe(false);
    expect(parseTextMatrix("1 2\n3").valid).toBe(false);
  });
});
