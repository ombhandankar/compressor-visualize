import { buildHalfPelPlanes } from './interpolate';
import type { MotionVector, PaddedPlane } from './types';

/** x264 quarter-pel plane index tables (common/tables.c). */
const HPEL_REF0 = Uint8Array.from([0, 1, 1, 1, 0, 1, 1, 1, 2, 3, 3, 3, 0, 1, 1, 1]);
const HPEL_REF1 = Uint8Array.from([0, 0, 1, 0, 2, 2, 3, 2, 2, 2, 3, 2, 2, 2, 3, 2]);

export interface HalfPelReference {
  planes: Uint8Array[];
  stride: number;
  baseOffset: number;
}

export function buildHalfPelReference(
  plane: PaddedPlane,
  pixelX: number,
  pixelY: number,
): HalfPelReference {
  const planes = buildHalfPelPlanes(plane);
  const baseOffset = (pixelY + plane.pad) * plane.stride + (pixelX + plane.pad);
  return { planes, stride: plane.stride, baseOffset };
}

/**
 * Luma motion compensation for a rectangular block (normative quarter-pel, x264 mc_luma).
 * MV components are in quarter-pel units relative to the macroblock origin.
 */
export function mcLuma(
  ref: HalfPelReference,
  mv: MotionVector,
  width: number,
  height: number,
): number[] {
  const { planes, stride, baseOffset } = ref;
  const mvx = mv.x;
  const mvy = mv.y;
  const qpelIdx = ((mvy & 3) << 2) + (mvx & 3);
  const offset = (mvy >> 2) * stride + (mvx >> 2);
  const src1Offset = baseOffset + offset + ((mvy & 3) === 3 ? stride : 0);
  const plane1 = planes[HPEL_REF0[qpelIdx]];

  const out = new Array<number>(width * height);

  if (qpelIdx & 5) {
    const src2Offset = baseOffset + offset + ((mvx & 3) === 3 ? 1 : 0);
    const plane2 = planes[HPEL_REF1[qpelIdx]];
    let i = 0;
    for (let y = 0; y < height; y++) {
      const row1 = src1Offset + y * stride;
      const row2 = src2Offset + y * stride;
      for (let x = 0; x < width; x++) {
        out[i++] = (plane1[row1 + x] + plane2[row2 + x] + 1) >> 1;
      }
    }
  } else {
    let i = 0;
    for (let y = 0; y < height; y++) {
      const row = src1Offset + y * stride;
      for (let x = 0; x < width; x++) {
        out[i++] = plane1[row + x];
      }
    }
  }

  return out;
}

/**
 * Chroma motion compensation for 4:2:0 (eighth-pel bilinear, x264 mc_chroma on separate planes).
 * MV is in eighth-pel units (luma MV with chroma vertical scaling applied).
 */
export function mcChroma420(
  plane: PaddedPlane,
  pixelX: number,
  pixelY: number,
  mv: MotionVector,
  width: number,
  height: number,
): number[] {
  const { samples, stride, pad } = plane;
  const baseOffset = (pixelY + pad) * stride + (pixelX + pad);
  const mvx = mv.x;
  const mvy = mv.y;
  const d8x = mvx & 7;
  const d8y = mvy & 7;
  const cA = (8 - d8x) * (8 - d8y);
  const cB = d8x * (8 - d8y);
  const cC = (8 - d8x) * d8y;
  const cD = d8x * d8y;
  const origin = baseOffset + (mvy >> 3) * stride + (mvx >> 3);

  const out = new Array<number>(width * height);
  let i = 0;
  for (let y = 0; y < height; y++) {
    const row = origin + y * stride;
    const nextRow = row + stride;
    for (let x = 0; x < width; x++) {
      out[i++] =
        (cA * samples[row + x] +
          cB * samples[row + x + 1] +
          cC * samples[nextRow + x] +
          cD * samples[nextRow + x + 1] +
          32) >>
        6;
    }
  }
  return out;
}

/** Chroma MV scaling for 4:2:0 (x264 macroblock.c). */
export function chromaMvFromLuma(mv: MotionVector): MotionVector {
  return { x: mv.x, y: (2 * mv.y) >> 1 };
}
