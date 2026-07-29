import type { Block4x4 } from './transform';

/** H.264 quant matrices as flat row-major 4×4 blocks per qp%6. */
const QUANT_SCALE: number[][] = [
  [13107, 8066, 13107, 8066, 8066, 5243, 8066, 5243, 13107, 8066, 13107, 8066, 8066, 5243, 8066, 5243],
  [11916, 7490, 11916, 7490, 7490, 4660, 7490, 4660, 11916, 7490, 11916, 7490, 7490, 4660, 7490, 4660],
  [10082, 6254, 10082, 6254, 6254, 3890, 6254, 3890, 10082, 6254, 10082, 6254, 6254, 3890, 6254, 3890],
  [9362, 5825, 9362, 5825, 5825, 3625, 5825, 3625, 9362, 5825, 9362, 5825, 5825, 3625, 5825, 3625],
  [8192, 5243, 8192, 5243, 5243, 3355, 5243, 3355, 8192, 5243, 8192, 5243, 5243, 3355, 5243, 3355],
  [7282, 4559, 7282, 4559, 4559, 2893, 4559, 2893, 7282, 4559, 7282, 4559, 4559, 2893, 4559, 2893],
];

const DEQUANT_SCALE: number[][] = [
  [10, 13, 10, 13, 13, 16, 13, 16, 10, 13, 10, 13, 13, 16, 13, 16],
  [11, 14, 11, 14, 14, 18, 14, 18, 11, 14, 11, 14, 14, 18, 14, 18],
  [13, 16, 13, 16, 16, 20, 16, 20, 13, 16, 13, 16, 16, 20, 16, 20],
  [14, 18, 14, 18, 18, 23, 18, 23, 14, 18, 14, 18, 18, 23, 18, 23],
  [16, 20, 16, 20, 20, 25, 20, 25, 16, 20, 16, 20, 20, 25, 20, 25],
  [18, 23, 18, 23, 23, 29, 23, 29, 18, 23, 18, 23, 23, 29, 23, 29],
];

function matrixScale(table: number[][], qRem: number, row: number, col: number): number {
  return table[qRem][row * 4 + col] ?? 0;
}

function clampQp(qp: number): number {
  return Math.max(0, Math.min(51, Math.round(qp)));
}

function quantPosition(index: number): { row: number; col: number } {
  return { row: (index >> 2) & 3, col: index & 3 };
}

/**
 * Normative H.264 forward quant for 4×4 transform coefficients (inter, no trellis).
 * Labeled browser recomputation — x264 may differ due to deadzone/RDO.
 */
export function forwardQuant4x4(coefficients: Block4x4, qp: number): Block4x4 {
  const q = clampQp(qp);
  const qBits = 15 + Math.floor(q / 6);
  const qRem = q % 6;
  const offset = 1 << (qBits - 1);
  const out = new Array<number>(16);

  for (let i = 0; i < 16; i++) {
    const coeff = coefficients[i] ?? 0;
    if (coeff === 0) {
      out[i] = 0;
      continue;
    }
    const { row, col } = quantPosition(i);
    const scale = matrixScale(QUANT_SCALE, qRem, row, col);
    const level = (Math.abs(coeff) * scale + offset) >> qBits;
    out[i] = coeff < 0 ? -level : level;
  }
  return out;
}

/** Normative H.264 inverse quant for 4×4 levels. */
export function inverseQuant4x4(levels: Block4x4, qp: number): Block4x4 {
  const q = clampQp(qp);
  const shift = Math.floor(q / 6);
  const qRem = q % 6;
  const out = new Array<number>(16);

  for (let i = 0; i < 16; i++) {
    const level = levels[i] ?? 0;
    if (level === 0) {
      out[i] = 0;
      continue;
    }
    const { row, col } = quantPosition(i);
    const scale = matrixScale(DEQUANT_SCALE, qRem, row, col);
    const magnitude = (Math.abs(level) * scale) << shift;
    out[i] = level < 0 ? -magnitude : magnitude;
  }
  return out;
}

export function forwardQuant16x16(coeffBlocks: Block4x4[], qp: number): Block4x4[] {
  return coeffBlocks.map((block) => forwardQuant4x4(block, qp));
}

export function inverseQuant16x16(levelBlocks: Block4x4[], qp: number): Block4x4[] {
  return levelBlocks.map((block) => inverseQuant4x4(block, qp));
}

export function countNonzeroLevels(levelBlocks: Block4x4[]): number {
  let count = 0;
  for (const block of levelBlocks) {
    for (const value of block) {
      if (value !== 0) count++;
    }
  }
  return count;
}

export function maxAbsLevel(levelBlocks: Block4x4[]): number {
  let max = 0;
  for (const block of levelBlocks) {
    for (const value of block) {
      const abs = Math.abs(value);
      if (abs > max) max = abs;
    }
  }
  return max;
}
