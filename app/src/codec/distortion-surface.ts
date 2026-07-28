import {
  paddedPlaneFromRaw,
  predictInter16x16,
} from './predict';
import { sad16x16, satd16x16 } from './metrics';
import type { OfflineDistortionSurface } from '../types/journey';

const QPEL_PER_PIXEL = 4;
const PIXEL_RANGE = 16;
const QPEL_RANGE = PIXEL_RANGE * QPEL_PER_PIXEL;
const GRID = QPEL_RANGE * 2 + 1;

function dummyChromaPlane(width: number, height: number) {
  return paddedPlaneFromRaw(new Uint8Array(width * height), width, height);
}

export function buildOfflineDistortionSurface(input: {
  refLuma: Uint8Array;
  width: number;
  height: number;
  mbPixelX: number;
  mbPixelY: number;
  lumaSource: number[];
  anchorMv: [number, number];
  winnerMv: [number, number];
}): OfflineDistortionSurface {
  const { width, height, mbPixelX, mbPixelY, lumaSource, anchorMv, winnerMv } = input;
  const chromaW = width / 2;
  const chromaH = height / 2;

  const refLuma = paddedPlaneFromRaw(input.refLuma, width, height);
  const refCb = dummyChromaPlane(chromaW, chromaH);
  const refCr = dummyChromaPlane(chromaW, chromaH);

  const sad: number[] = [];
  const satd: number[] = [];
  const [anchorX, anchorY] = anchorMv;

  for (let dy = -QPEL_RANGE; dy <= QPEL_RANGE; dy++) {
    for (let dx = -QPEL_RANGE; dx <= QPEL_RANGE; dx++) {
      const pred = predictInter16x16(refLuma, refCb, refCr, mbPixelX, mbPixelY, {
        x: anchorX + dx,
        y: anchorY + dy,
      });
      sad.push(sad16x16(lumaSource, pred.luma));
      satd.push(satd16x16(lumaSource, pred.luma));
    }
  }

  return {
    origin: 'reproduced',
    description:
      'Exhaustive luma SAD/SATD over a ±16 px quarter-pel window anchored at MVP. Teaching surface only — not x264 search sequence.',
    referenceFrameIndex: 0,
    referenceKind: 'post-deblock-recon',
    mvUnits: 'quarter-pel',
    anchorMv,
    offsetRange: {
      dx: [-QPEL_RANGE, QPEL_RANGE],
      dy: [-QPEL_RANGE, QPEL_RANGE],
    },
    dimensions: { width: 129, height: 129 },
    winnerMv,
    sad,
    satd,
  };
}

export function winnerSurfaceIndex(
  anchorMv: [number, number],
  winnerMv: [number, number],
): number {
  const dx = winnerMv[0] - anchorMv[0];
  const dy = winnerMv[1] - anchorMv[1];
  return (dy + QPEL_RANGE) * GRID + (dx + QPEL_RANGE);
}

export const DISTORTION_SURFACE_GRID = GRID;
export const DISTORTION_SURFACE_QPEL_RANGE = QPEL_RANGE;
