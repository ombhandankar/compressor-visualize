import type { JourneyBundle } from '../types/journey';
import { assetUrl } from './assetUrl';

export type BundleRoot = 'captured' | 'fixture';

export function bundleDataRoot(origin: JourneyBundle['provenance']['origin']): BundleRoot {
  return origin === 'fixture' ? 'fixture' : 'captured';
}

export function bundleAssetUrl(_bundle: JourneyBundle, root: BundleRoot, relativePath: string): string {
  return assetUrl(`data/${root}/${relativePath}`);
}

export function refFrameAssetPath(bundle: JourneyBundle): string | null {
  return bundle.assets?.refFrame ?? bundle.frames.idr.assetPath ?? null;
}

/** Decode an 8-bit grayscale PNG into a row-major luma plane. */
export async function loadLumaPlaneFromPng(url: string, width: number, height: number): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load luma PNG: ${response.status}`);
  }
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);
  if (bitmap.width !== width || bitmap.height !== height) {
    throw new Error(`Luma PNG size ${bitmap.width}×${bitmap.height} ≠ expected ${width}×${height}`);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.drawImage(bitmap, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const plane = new Uint8Array(width * height);
  for (let i = 0; i < plane.length; i++) {
    plane[i] = data[i * 4] ?? 0;
  }
  bitmap.close();
  return plane;
}
