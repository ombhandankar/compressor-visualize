/** source − prediction (signed residual samples). */
export function residualBlock(source: number[], prediction: number[]): number[] {
  const out = new Array<number>(source.length);
  for (let i = 0; i < source.length; i++) {
    out[i] = source[i] - prediction[i];
  }
  return out;
}

export function maxAbsResidual(residual: number[]): number {
  let max = 0;
  for (const v of residual) {
    const a = Math.abs(v);
    if (a > max) max = a;
  }
  return max;
}
