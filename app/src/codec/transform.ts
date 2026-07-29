/** H.264 4×4 integer transform (x264/JM formulation). */

export const BLOCK_4X4 = 4;
export const LUMA_4X4_BLOCKS_PER_MB = 16;

/** Row-major 4×4 block as length-16 array. */
export type Block4x4 = number[];

function toMatrix4(flat: Block4x4): number[][] {
  const m: number[][] = Array.from({ length: 4 }, () => Array(4).fill(0));
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      m[y][x] = flat[y * 4 + x] ?? 0;
    }
  }
  return m;
}

function fromMatrix4(m: number[][]): Block4x4 {
  const out = new Array<number>(16);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      out[y * 4 + x] = m[y][x];
    }
  }
  return out;
}

/** Forward 4×4 integer transform on a spatial residual block. */
export function forwardTransform4x4(block: Block4x4): Block4x4 {
  const d = toMatrix4(block);
  const tmp: number[][] = Array.from({ length: 4 }, () => Array(4).fill(0));

  for (let i = 0; i < 4; i++) {
    tmp[i][0] = d[i][0] + d[i][3];
    tmp[i][1] = d[i][1] + d[i][2];
    tmp[i][2] = d[i][1] - d[i][2];
    tmp[i][3] = d[i][0] - d[i][3];

    d[i][0] = tmp[i][0] + tmp[i][1];
    d[i][1] = (tmp[i][3] << 1) + tmp[i][2];
    d[i][2] = tmp[i][0] - tmp[i][1];
    d[i][3] = tmp[i][3] - (tmp[i][2] << 1);
  }

  for (let i = 0; i < 4; i++) {
    tmp[0][i] = d[0][i] + d[3][i];
    tmp[1][i] = d[1][i] + d[2][i];
    tmp[2][i] = d[1][i] - d[2][i];
    tmp[3][i] = d[0][i] - d[3][i];

    d[0][i] = tmp[0][i] + tmp[1][i];
    d[1][i] = (tmp[3][i] << 1) + tmp[2][i];
    d[2][i] = tmp[0][i] - tmp[1][i];
    d[3][i] = tmp[3][i] - (tmp[2][i] << 1);
  }

  return fromMatrix4(d);
}

/**
 * Inverse 4×4 integer transform.
 * When `scaled` is true (default), applies the H.264 (+32)>>6 rounding used before reconstruction.
 */
export function inverseTransform4x4(coefficients: Block4x4, scaled = true): Block4x4 {
  const d = toMatrix4(coefficients);
  const block: number[][] = Array.from({ length: 4 }, () => Array(4).fill(0));
  const out: number[][] = Array.from({ length: 4 }, () => Array(4).fill(0));

  for (let i = 0; i < 4; i++) {
    const z0 = d[i][0];
    const z1 = d[i][1];
    const z2 = d[i][2];
    const z3 = d[i][3];
    const a0 = z0 + z2;
    const a1 = z0 - z2;
    const a2 = (z1 >> 1) - z3;
    const a3 = z1 + (z3 >> 1);
    block[i][0] = a0 + a3;
    block[i][1] = a1 + a2;
    block[i][2] = a1 - a2;
    block[i][3] = a0 - a3;
  }

  for (let i = 0; i < 4; i++) {
    const a0 = block[0][i] + block[2][i];
    const a1 = block[0][i] - block[2][i];
    const a2 = (block[1][i] >> 1) - block[3][i];
    const a3 = block[1][i] + (block[3][i] >> 1);
    out[0][i] = a0 + a3;
    out[1][i] = a1 + a2;
    out[2][i] = a1 - a2;
    out[3][i] = a0 - a3;
  }

  if (!scaled) return fromMatrix4(out);

  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      out[y][x] = (out[y][x] + 32) >> 6;
    }
  }
  return fromMatrix4(out);
}

/** Split a 16×16 row-major block into sixteen 4×4 luma sub-blocks (raster order). */
export function extract4x4Blocks(block16: number[], blockSize = 16): Block4x4[] {
  const blocksPerSide = blockSize / 4;
  const blocks: Block4x4[] = [];

  for (let by = 0; by < blocksPerSide; by++) {
    for (let bx = 0; bx < blocksPerSide; bx++) {
      const block: Block4x4 = new Array(16);
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          block[y * 4 + x] = block16[(by * 4 + y) * blockSize + (bx * 4 + x)] ?? 0;
        }
      }
      blocks.push(block);
    }
  }
  return blocks;
}

/** Forward transform each 4×4 sub-block of a 16×16 residual. */
export function forwardTransform16x16(residual: number[]): Block4x4[] {
  return extract4x4Blocks(residual).map(forwardTransform4x4);
}

/** Inverse transform each 4×4 coefficient block and stitch into 16×16 spatial samples. */
export function inverseTransform16x16(coeffBlocks: Block4x4[], scaled = true): number[] {
  const out = new Array<number>(256).fill(0);
  const blocksPerSide = 4;

  for (let index = 0; index < coeffBlocks.length; index++) {
    const by = Math.floor(index / blocksPerSide);
    const bx = index % blocksPerSide;
    const spatial = inverseTransform4x4(coeffBlocks[index], scaled);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        out[(by * 4 + y) * 16 + (bx * 4 + x)] = spatial[y * 4 + x];
      }
    }
  }
  return out;
}

/** Spatial basis pattern: inverse transform of a unit impulse at (row, col) in coefficient raster. */
export function transformBasis4x4(row: number, col: number): Block4x4 {
  const impulse = new Array<number>(16).fill(0);
  impulse[row * 4 + col] = 64;
  return inverseTransform4x4(impulse, true);
}

export function countNonzeroCoefficients(coeffBlocks: Block4x4[]): number {
  let count = 0;
  for (const block of coeffBlocks) {
    for (const value of block) {
      if (value !== 0) count++;
    }
  }
  return count;
}

export function maxAbsCoefficient(coeffBlocks: Block4x4[]): number {
  let max = 0;
  for (const block of coeffBlocks) {
    for (const value of block) {
      const abs = Math.abs(value);
      if (abs > max) max = abs;
    }
  }
  return max;
}
