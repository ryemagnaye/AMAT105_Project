import { decomposeWithoutPivoting } from "../../src/lib/math/lu-decomposition";
import { verifyLUDecomposition } from "../../src/lib/math/verification";

function buildDeterministicMatrix(n: number): Float64Array {
  const data = new Float64Array(n * n);
  let s = 150 + n;
  const rand = () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  for (let r = 0; r < n; r++) {
    let offDiag = 0;
    for (let c = 0; c < n; c++) {
      if (r !== c) {
        const val = (rand() * 2 - 1) * 2;
        data[r * n + c] = val;
        offDiag += Math.abs(val);
      }
    }
    data[r * n + r] = offDiag + 2;
  }
  return data;
}

const dimensions = [10, 50, 100, 200, 500, 1000];

console.log("=== lu. Performance Benchmark (Node.js / V8 Float64Array) ===");
console.log("Dim\tOps\t\tDecompose (ms)\tVerify (ms)\tVerified\tRelResidual");

for (const n of dimensions) {
  const A = buildDeterministicMatrix(n);
  const res = decomposeWithoutPivoting(A, n, {
    recordHistory: n <= 500,
    recordCheckpoints: n <= 200,
  });
  const ver = verifyLUDecomposition(res.A, res.L, res.U, res.perm, n);
  console.log(
    `${n}x${n}\t${res.totalEliminationOps}\t\t${res.durationMs.toFixed(2)}\t\t${ver.durationMs.toFixed(2)}\t\t${ver.verified}\t\t${ver.relativeResidual.toExponential(2)}`
  );
}
