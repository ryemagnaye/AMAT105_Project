/**
 * Contiguous row-major matrix storage backed by Float64Array.
 * Keeps numerical computation independent of React/UI and efficient for large n × n matrices.
 */

export interface MatrixStorage {
  readonly n: number;
  readonly data: Float64Array;
}

export function createMatrix(n: number, fill = 0): MatrixStorage {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`Matrix dimension n must be a positive integer, received ${n}`);
  }
  const data = new Float64Array(n * n);
  if (fill !== 0) {
    data.fill(fill);
  }
  return { n, data };
}

export function createIdentityMatrix(n: number): MatrixStorage {
  const matrix = createMatrix(n, 0);
  for (let i = 0; i < n; i++) {
    matrix.data[i * n + i] = 1;
  }
  return matrix;
}

export function cloneMatrix(matrix: MatrixStorage): MatrixStorage {
  return {
    n: matrix.n,
    data: new Float64Array(matrix.data),
  };
}

export function from2DArray(rows: readonly (readonly number[])[]): MatrixStorage {
  const n = rows.length;
  if (n < 1) {
    throw new RangeError("Matrix must have at least 1 row.");
  }
  const data = new Float64Array(n * n);
  for (let r = 0; r < n; r++) {
    if (rows[r].length !== n) {
      throw new RangeError(
        `Matrix must be square (${n}×${n}), but row ${r + 1} has ${rows[r].length} columns.`
      );
    }
    const rowOffset = r * n;
    for (let c = 0; c < n; c++) {
      data[rowOffset + c] = rows[r][c];
    }
  }
  return { n, data };
}

export function to2DArray(matrix: MatrixStorage): number[][] {
  const { n, data } = matrix;
  const result: number[][] = new Array(n);
  for (let r = 0; r < n; r++) {
    const row = new Array<number>(n);
    const offset = r * n;
    for (let c = 0; c < n; c++) {
      row[c] = data[offset + c];
    }
    result[r] = row;
  }
  return result;
}

export function getCell(matrix: MatrixStorage, row: number, col: number): number {
  return matrix.data[row * matrix.n + col];
}

export function setCell(matrix: MatrixStorage, row: number, col: number, value: number): void {
  matrix.data[row * matrix.n + col] = value;
}

export function swapMatrixRows(
  matrix: MatrixStorage,
  row1: number,
  row2: number,
  maxColExclusive = matrix.n
): void {
  if (row1 === row2) return;
  const { n, data } = matrix;
  const off1 = row1 * n;
  const off2 = row2 * n;
  for (let c = 0; c < maxColExclusive; c++) {
    const tmp = data[off1 + c];
    data[off1 + c] = data[off2 + c];
    data[off2 + c] = tmp;
  }
}

export function buildPermutationMatrix(perm: Int32Array): MatrixStorage {
  const n = perm.length;
  const P = createMatrix(n, 0);
  for (let r = 0; r < n; r++) {
    P.data[r * n + perm[r]] = 1;
  }
  return P;
}

export function maxAbsValue(data: Float64Array): number {
  let max = 0;
  for (let i = 0; i < data.length; i++) {
    const abs = Math.abs(data[i]);
    if (abs > max) max = abs;
  }
  return max;
}

export function frobeniusNorm(data: Float64Array): number {
  let scale = 0;
  let sumSq = 1;
  let hasNonZero = false;
  for (let i = 0; i < data.length; i++) {
    const abs = Math.abs(data[i]);
    if (abs === 0) continue;
    if (!hasNonZero) {
      scale = abs;
      sumSq = 1;
      hasNonZero = true;
    } else if (abs > scale) {
      const ratio = scale / abs;
      sumSq = 1 + sumSq * ratio * ratio;
      scale = abs;
    } else {
      const ratio = abs / scale;
      sumSq += ratio * ratio;
    }
  }
  return hasNonZero ? scale * Math.sqrt(sumSq) : 0;
}
