import { buildPaddedPlane } from './border';
import {
  buildHalfPelReference,
  chromaMvFromLuma,
  mcChroma420,
  mcLuma,
} from './motion';
import type { MotionVector, PaddedPlane } from './types';

export interface InterPrediction {
  luma: number[];
  chromaCb: number[];
  chromaCr: number[];
}

/**
 * P_L0 16×16 inter prediction from post-deblock reference planes.
 * pixelX/pixelY are luma coordinates of the macroblock top-left corner.
 */
export function predictInter16x16(
  refLuma: PaddedPlane,
  refCb: PaddedPlane,
  refCr: PaddedPlane,
  pixelX: number,
  pixelY: number,
  mv: MotionVector,
): InterPrediction {
  const lumaRef = buildHalfPelReference(refLuma, pixelX, pixelY);
  const chromaMv = chromaMvFromLuma(mv);
  const chromaX = pixelX >> 1;
  const chromaY = pixelY >> 1;

  return {
    luma: mcLuma(lumaRef, mv, 16, 16),
    chromaCb: mcChroma420(refCb, chromaX, chromaY, chromaMv, 8, 8),
    chromaCr: mcChroma420(refCr, chromaX, chromaY, chromaMv, 8, 8),
  };
}

export function paddedPlaneFromRaw(
  raw: Uint8Array,
  width: number,
  height: number,
): PaddedPlane {
  return buildPaddedPlane(raw, width, height);
}
