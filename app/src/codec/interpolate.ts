import { clipPixel } from './clip';
import type { PaddedPlane } from './types';

function tapFilterAt(values: ArrayLike<number>, index: number, step: number): number {
  return (
    values[index - 2 * step] +
    values[index + 3 * step] -
    5 * (values[index - step] + values[index + 2 * step]) +
    20 * (values[index] + values[index + step])
  );
}

/**
 * Build half-pel filtered planes [full, horizontal, vertical, center] over the padded region.
 * Matches x264 hpel_filter for 8-bit Main profile.
 */
export function buildHalfPelPlanes(plane: PaddedPlane): Uint8Array[] {
  const { samples, stride, width, height, pad } = plane;
  const paddedWidth = width + 2 * pad;
  const paddedHeight = height + 2 * pad;
  const size = stride * paddedHeight;

  const full = samples;
  const horizontal = new Uint8Array(size);
  const vertical = new Uint8Array(size);
  const center = new Uint8Array(size);
  const buf = new Int32Array(paddedWidth + 5);

  for (let y = 0; y < paddedHeight; y++) {
    const rowOffset = y * stride;
    for (let x = -2; x < paddedWidth + 3; x++) {
      const px = Math.max(0, Math.min(paddedWidth - 1, x));
      const v = tapFilterAt(samples, rowOffset + px, stride);
      vertical[rowOffset + px] = clipPixel((v + 16) >> 5);
      buf[x + 2] = v;
    }
    for (let x = 0; x < paddedWidth; x++) {
      const cv = tapFilterAt(buf, x + 2, 1);
      center[rowOffset + x] = clipPixel((cv + 512) >> 10);
      const hv = tapFilterAt(samples, rowOffset + x, 1);
      horizontal[rowOffset + x] = clipPixel((hv + 16) >> 5);
    }
  }

  return [full, horizontal, vertical, center];
}
