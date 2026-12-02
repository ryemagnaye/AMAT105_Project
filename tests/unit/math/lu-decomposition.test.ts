import { describe, expect, it } from "vitest";
import { decomposeWithoutPivoting } from "@/lib/math/lu-decomposition";
import { decomposePartialPivoting } from "@/lib/math/lu-pivoting";
import { from2DArray } from "@/lib/math/matrix-storage";
import { verifyLUDecomposition } from "@/lib/math/verification";
import { reconstructOperationDetail, reconstructStateAfterOperation } from "@/lib/solution/history-replay";
import { generateDeterministicDiagonallyDominant } from "@/features/matrix/constants/examples";
import { parseMatrixNumber } from "@/lib/parsers/number-parser";

describe("LU Decomposition Engine", () => {
  it("computes the Institute of Computer Science, UPLB worked example accurately", () => {
    const A = from2DArray([
      [3, -0.1, -0.2],
      [0.1, 7, -0.3],
      [0.3, -0.2, 10],
    ]);

    const res = decomposeWithoutPivoting(A.data, 3);
    expect(res.status).toBe("success");
    expect(res.rowExchanges).toBe(0);
    expect(res.totalEliminationOps).toBe(3);

    // Check L
    expect(res.L[0 * 3 + 0]).toBe(1);
    expect(res.L[1 * 3 + 0]).toBeCloseTo(0.033333333, 8);
    expect(res.L[2 * 3 + 0]).toBeCloseTo(0.1, 8);
    expect(res.L[2 * 3 + 1]).toBeCloseTo(-0.027129938, 8);

    // Check U
    expect(res.U[0 * 3 + 0]).toBe(3);
    expect(res.U[1 * 3 + 1]).toBeCloseTo(7.003333333, 8);
    expect(res.U[1 * 3 + 2]).toBeCloseTo(-0.293333333, 8);
    expect(res.U[2 * 3 + 2]).toBeCloseTo(10.012041885, 8);

    // Exact determinant of A is 210.353 (handout lists ~210.252 due to intermediate rounding)
    expect(res.determinant?.value).toBeCloseTo(210.353, 8);

    // Verify LU ≈ A
    const ver = verifyLUDecomposition(res.A, res.L, res.U, res.perm, 3);
    expect(ver.verified).toBe(true);
    expect(ver.maxAbsResidual).toBeLessThan(1e-13);
  });

  it("handles 1×1 matrices", () => {
    const A = from2DArray([[42]]);
    const res = decomposeWithoutPivoting(A.data, 1);
    expect(res.status).toBe("success");
    expect(res.L[0]).toBe(1);
    expect(res.U[0]).toBe(42);
    expect(res.determinant?.value).toBe(42);
    expect(res.operations).toHaveLength(0);
  });

  it("stops on zero pivot without pivoting and succeeds with partial pivoting", () => {
    const A = from2DArray([
      [0, 2],
      [1, 3],
    ]);

    const noPivRes = decomposeWithoutPivoting(A.data, 2);
    expect(noPivRes.status).toBe("zero_pivot");
    expect(noPivRes.stoppedAt).toEqual({ stage: 0, pivotRow: 0, pivotCol: 0 });
    expect(noPivRes.warnings.some((w) => w.code === "ZERO_PIVOT")).toBe(true);

    const pivRes = decomposePartialPivoting(A.data, 2);
    expect(pivRes.status).toBe("success");
    expect(pivRes.rowExchanges).toBe(1);
    expect(pivRes.determinant?.value).toBeCloseTo(-2, 10);

    const ver = verifyLUDecomposition(pivRes.A, pivRes.L, pivRes.U, pivRes.perm, 2);
    expect(ver.verified).toBe(true);
    expect(ver.maxAbsResidual).toBeLessThan(1e-14);
  });

  it("handles singular matrix [[1, 2], [2, 4]] with det = 0 and reports singularity", () => {
    const A = from2DArray([
      [1, 2],
      [2, 4],
    ]);

    const res = decomposeWithoutPivoting(A.data, 2);
    expect(res.status).toBe("success");
    expect(res.determinant?.value).toBe(0);
    expect(res.determinant?.isSingular).toBe(true);
    expect(res.warnings.some((w) => w.code === "SINGULAR_MATRIX")).toBe(true);

    const ver = verifyLUDecomposition(res.A, res.L, res.U, res.perm, 2);
    expect(ver.verified).toBe(true);
  });

  it("warns on near-zero pivot", () => {
    const A = from2DArray([
      [1e-14, 1],
      [1, 1],
    ]);
    const res = decomposeWithoutPivoting(A.data, 2);
    expect(res.status).toBe("success");
    expect(res.warnings.some((w) => w.code === "NEAR_ZERO_PIVOT")).toBe(true);
  });

  it("reconstructs intermediate operation states accurately for both standard and partial pivoting", () => {
    const A = from2DArray([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 10],
    ]);
    const res = decomposePartialPivoting(A.data, 3);
    expect(res.status).toBe("success");

    const lastIdx = res.operations.length - 1;
    const finalReplay = reconstructStateAfterOperation(res, lastIdx);
    for (let i = 0; i < 9; i++) {
      expect(finalReplay.L[i]).toBeCloseTo(res.L[i], 14);
      expect(finalReplay.U[i]).toBeCloseTo(res.U[i], 14);
    }

    // Check normalized row in an elimination step
    const elimIdx = res.operations.findIndex((op) => op.type === "eliminate");
    expect(elimIdx).toBeGreaterThanOrEqual(0);
    const detail = reconstructOperationDetail(res, elimIdx);
    expect(detail.normalizedRow).toBeDefined();
    expect(detail.pivotRowValues).toBeDefined();
    if (detail.operation.type === "eliminate" && detail.normalizedRow && detail.pivotRowValues) {
      for (let k = 0; k < 3; k++) {
        expect(detail.normalizedRow[k]).toBeCloseTo(
          detail.operation.multiplier * detail.pivotRowValues[k],
          14
        );
      }
    }
  });

  it("computes and verifies a 100×100 matrix accurately", () => {
    const strGrid = generateDeterministicDiagonallyDominant(100, 150);
    const data = new Float64Array(100 * 100);
    for (let r = 0; r < 100; r++) {
      for (let c = 0; c < 100; c++) {
        data[r * 100 + c] = parseMatrixNumber(strGrid[r][c]).value;
      }
    }

    const res = decomposeWithoutPivoting(data, 100);
    expect(res.status).toBe("success");
    expect(res.totalEliminationOps).toBe(4950);

    const ver = verifyLUDecomposition(res.A, res.L, res.U, res.perm, 100);
    expect(ver.verified).toBe(true);
    expect(ver.relativeResidual).toBeLessThan(1e-11);
  });
});
