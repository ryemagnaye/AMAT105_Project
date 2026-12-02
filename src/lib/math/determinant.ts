export interface DeterminantResult {
  /** Standard floating-point determinant; may be Infinity/-Infinity on overflow or 0 on underflow. */
  value: number;
  /** Exact sign (-1, 0, or 1) derived from diagonal signs and row exchanges. */
  sign: -1 | 0 | 1;
  /** Base-10 logarithm of |det(A)|, valid even when value overflows/underflows. -Infinity if 0. */
  log10Abs: number;
  /** Normalized scientific representation mantissa × 10^exponent when non-zero. */
  scientific: { mantissa: number; exponent: number } | null;
  overflowed: boolean;
  underflowed: boolean;
  isSingular: boolean;
  rowExchanges: number;
  diagonal: Float64Array;
}

export function computeDeterminantFromU(
  U: Float64Array,
  n: number,
  rowExchanges = 0
): DeterminantResult {
  const diagonal = new Float64Array(n);
  let sign: -1 | 0 | 1 = rowExchanges % 2 === 0 ? 1 : -1;
  let log10Abs = 0;
  let value = rowExchanges % 2 === 0 ? 1 : -1;
  let hasZero = false;

  for (let i = 0; i < n; i++) {
    const d = U[i * n + i];
    diagonal[i] = d;
    if (d === 0) {
      hasZero = true;
      sign = 0;
      value = 0;
      log10Abs = -Infinity;
    } else if (!hasZero) {
      if (d < 0) sign = (sign * -1) as -1 | 1;
      log10Abs += Math.log10(Math.abs(d));
      value *= d;
    }
  }

  if (hasZero) {
    return {
      value: 0,
      sign: 0,
      log10Abs: -Infinity,
      scientific: null,
      overflowed: false,
      underflowed: false,
      isSingular: true,
      rowExchanges,
      diagonal,
    };
  }

  const overflowed = !Number.isFinite(value);
  const underflowed = value === 0 && !hasZero;

  const exponent = Math.floor(log10Abs);
  const mantissa = sign * Math.pow(10, log10Abs - exponent);

  return {
    value,
    sign,
    log10Abs,
    scientific: { mantissa, exponent },
    overflowed,
    underflowed,
    isSingular: false,
    rowExchanges,
    diagonal,
  };
}
