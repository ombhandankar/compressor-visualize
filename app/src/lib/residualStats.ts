/** Unsigned sample histogram (e.g. luma 0–255). */
export function unsignedHistogram(samples: number[], binCount = 256): number[] {
  const bins = new Array<number>(binCount).fill(0);
  for (const v of samples) {
    const clamped = Math.max(0, Math.min(binCount - 1, Math.round(v)));
    bins[clamped]! += 1;
  }
  return bins;
}

/** Signed residual histogram over inclusive [min, max]. */
export function signedHistogram(
  residual: number[],
  min: number,
  max: number,
): { bins: number[]; min: number; max: number } {
  const span = max - min + 1;
  const bins = new Array<number>(span).fill(0);
  for (const v of residual) {
    const clamped = Math.max(min, Math.min(max, Math.round(v)));
    bins[clamped - min]! += 1;
  }
  return { bins, min, max };
}

export function residualDisplayValue(residual: number, amplification: number): number {
  return Math.max(0, Math.min(255, Math.round(128 + residual * amplification)));
}

export function amplifiedResidualBlock(residual: number[], amplification: number): number[] {
  return residual.map((v) => residualDisplayValue(v, amplification));
}

export function nonzeroResidualCount(residual: number[]): number {
  return residual.filter((v) => v !== 0).length;
}
