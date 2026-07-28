const BITS_PER_SUM = 16;

type Sum2 = number;

function abs2(a: Sum2): Sum2 {
  const s = ((a >> (BITS_PER_SUM - 1)) & ((1 << BITS_PER_SUM) + 1)) * -1;
  return (a + s) ^ s;
}

function hadamard4(
  s0: Sum2,
  s1: Sum2,
  s2: Sum2,
  s3: Sum2,
): [Sum2, Sum2, Sum2, Sum2] {
  const t0 = s0 + s1;
  const t1 = s0 - s1;
  const t2 = s2 + s3;
  const t3 = s2 - s3;
  return [t0 + t2, t1 + t3, t0 - t2, t1 - t3];
}

function satd4x4(pix1: number[], stride1: number, pix2: number[], stride2: number, off1 = 0, off2 = 0): number {
  const tmp: [Sum2, Sum2][] = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  let sum = 0;

  for (let i = 0; i < 4; i++) {
    const a0 = pix1[off1 + i * stride1 + 0] - pix2[off2 + i * stride2 + 0];
    const a1 = pix1[off1 + i * stride1 + 1] - pix2[off2 + i * stride2 + 1];
    const b0 = (a0 + a1) + ((a0 - a1) << BITS_PER_SUM);
    const a2 = pix1[off1 + i * stride1 + 2] - pix2[off2 + i * stride2 + 2];
    const a3 = pix1[off1 + i * stride1 + 3] - pix2[off2 + i * stride2 + 3];
    const b1 = (a2 + a3) + ((a2 - a3) << BITS_PER_SUM);
    tmp[i][0] = b0 + b1;
    tmp[i][1] = b0 - b1;
  }

  for (let i = 0; i < 2; i++) {
    const [a0, a1, a2, a3] = hadamard4(tmp[0][i], tmp[1][i], tmp[2][i], tmp[3][i]);
    const packed = abs2(a0) + abs2(a1) + abs2(a2) + abs2(a3);
    sum += (packed & 0xffff) + (packed >> BITS_PER_SUM);
  }
  return sum >> 1;
}

function satd8x4(
  pix1: number[],
  stride1: number,
  pix2: number[],
  stride2: number,
  off1 = 0,
  off2 = 0,
): number {
  const tmp: Sum2[][] = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  let sum = 0;

  for (let i = 0; i < 4; i++) {
    const a0 =
      pix1[off1 + i * stride1 + 0] - pix2[off2 + i * stride2 + 0] +
      ((pix1[off1 + i * stride1 + 4] - pix2[off2 + i * stride2 + 4]) << BITS_PER_SUM);
    const a1 =
      pix1[off1 + i * stride1 + 1] - pix2[off2 + i * stride2 + 1] +
      ((pix1[off1 + i * stride1 + 5] - pix2[off2 + i * stride2 + 5]) << BITS_PER_SUM);
    const a2 =
      pix1[off1 + i * stride1 + 2] - pix2[off2 + i * stride2 + 2] +
      ((pix1[off1 + i * stride1 + 6] - pix2[off2 + i * stride2 + 6]) << BITS_PER_SUM);
    const a3 =
      pix1[off1 + i * stride1 + 3] - pix2[off2 + i * stride2 + 3] +
      ((pix1[off1 + i * stride1 + 7] - pix2[off2 + i * stride2 + 7]) << BITS_PER_SUM);
    [tmp[i][0], tmp[i][1], tmp[i][2], tmp[i][3]] = hadamard4(a0, a1, a2, a3);
  }

  for (let i = 0; i < 4; i++) {
    const [a0, a1, a2, a3] = hadamard4(tmp[0][i], tmp[1][i], tmp[2][i], tmp[3][i]);
    sum += abs2(a0) + abs2(a1) + abs2(a2) + abs2(a3);
  }
  return ((sum & 0xffff) + (sum >> BITS_PER_SUM)) >> 1;
}

/** Sum of absolute differences for a 16×16 block stored row-major with stride 16. */
export function sad16x16(pix1: number[], pix2: number[]): number {
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    sum += Math.abs(pix1[i] - pix2[i]);
  }
  return sum;
}

/** SATD for 16×16 blocks (x264 x264_pixel_satd_16x16). */
export function satd16x16(pix1: number[], pix2: number[]): number {
  const s = 16;
  return (
    satd8x4(pix1, s, pix2, s, 0, 0) +
    satd8x4(pix1, s, pix2, s, 4 * s, 4 * s) +
    satd8x4(pix1, s, pix2, s, 8, 8) +
    satd8x4(pix1, s, pix2, s, 8 + 4 * s, 8 + 4 * s) +
    satd8x4(pix1, s, pix2, s, 8 * s, 8 * s) +
    satd8x4(pix1, s, pix2, s, 12 * s, 12 * s) +
    satd8x4(pix1, s, pix2, s, 8 + 8 * s, 8 + 8 * s) +
    satd8x4(pix1, s, pix2, s, 8 + 12 * s, 8 + 12 * s)
  );
}

/** SATD for arbitrary equal-length blocks (stride = width). */
export function satdBlock(pix1: number[], pix2: number[], width: number, height: number): number {
  if (width === 16 && height === 16) return satd16x16(pix1, pix2);
  if (width === 4 && height === 4) return satd4x4(pix1, width, pix2, width);
  throw new Error(`satdBlock: unsupported size ${width}x${height}`);
}
