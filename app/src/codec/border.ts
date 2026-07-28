import type { PaddedPlane } from './types';

export const H264_PAD = 32;

/**
 * Build a padded plane with replicated border extension (x264 PADH/PADV).
 */
export function buildPaddedPlane(
  raw: Uint8Array,
  width: number,
  height: number,
  pad = H264_PAD,
): PaddedPlane {
  const stride = width + 2 * pad;
  const planeHeight = height + 2 * pad;
  const samples = new Uint8Array(stride * planeHeight);

  for (let row = 0; row < height; row++) {
    const srcRow = row * width;
    const dstRow = (row + pad) * stride + pad;
    samples.set(raw.subarray(srcRow, srcRow + width), dstRow);
  }

  replicateBorder(samples, width, height, stride, pad);
  return { width, height, stride, pad, samples };
}

export function replicateBorder(
  samples: Uint8Array,
  width: number,
  height: number,
  stride: number,
  pad: number,
): void {
  const planeHeight = height + 2 * pad;

  for (let row = 0; row < planeHeight; row++) {
    const left = samples[row * stride + pad];
    const right = samples[row * stride + pad + width - 1];
    for (let col = 0; col < pad; col++) {
      samples[row * stride + col] = left;
      samples[row * stride + pad + width + col] = right;
    }
  }

  for (let col = 0; col < stride; col++) {
    const top = samples[pad * stride + col];
    const bottom = samples[(pad + height - 1) * stride + col];
    for (let row = 0; row < pad; row++) {
      samples[row * stride + col] = top;
      samples[(pad + height + row) * stride + col] = bottom;
    }
  }
}
