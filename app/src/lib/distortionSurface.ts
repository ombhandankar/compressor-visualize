import { DISTORTION_SURFACE_GRID, DISTORTION_SURFACE_QPEL_RANGE } from '../codec';
import type { OfflineDistortionSurface } from '../types/journey';

export type DistortionMetric = 'sad' | 'satd';

const GRID = DISTORTION_SURFACE_GRID;
const QPEL_RANGE = DISTORTION_SURFACE_QPEL_RANGE;

export function surfaceIndexFromOffset(dx: number, dy: number): number {
  return (dy + QPEL_RANGE) * GRID + (dx + QPEL_RANGE);
}

export function offsetFromSurfaceIndex(index: number): { dx: number; dy: number } {
  const row = Math.floor(index / GRID);
  const col = index % GRID;
  return { dx: col - QPEL_RANGE, dy: row - QPEL_RANGE };
}

export function mvFromSurfaceOffset(anchorMv: [number, number], dx: number, dy: number): [number, number] {
  return [anchorMv[0] + dx, anchorMv[1] + dy];
}

export function surfaceOffsetFromMv(anchorMv: [number, number], mv: [number, number]): { dx: number; dy: number } {
  return { dx: mv[0] - anchorMv[0], dy: mv[1] - anchorMv[1] };
}

export function clampSurfaceOffset(dx: number, dy: number): { dx: number; dy: number } {
  return {
    dx: Math.max(-QPEL_RANGE, Math.min(QPEL_RANGE, dx)),
    dy: Math.max(-QPEL_RANGE, Math.min(QPEL_RANGE, dy)),
  };
}

export function surfaceMetricValue(
  surface: OfflineDistortionSurface,
  metric: DistortionMetric,
  dx: number,
  dy: number,
): number {
  const idx = surfaceIndexFromOffset(dx, dy);
  return metric === 'sad' ? surface.sad[idx]! : surface.satd[idx]!;
}

export function surfaceMinMax(surface: OfflineDistortionSurface, metric: DistortionMetric): { min: number; max: number } {
  const values = metric === 'sad' ? surface.sad : surface.satd;
  let min = values[0] ?? 0;
  let max = values[0] ?? 0;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { min, max };
}

export function formatMv(mv: [number, number]): string {
  return `(${mv[0]}, ${mv[1]})`;
}

export function formatMvPixels(mv: [number, number]): string {
  const x = mv[0] / 4;
  const y = mv[1] / 4;
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  return `(${fmt(x)}, ${fmt(y)}) px`;
}

/** Round each MV component to the nearest integer-pel (multiple of 4 in qpel units). */
export function nearestIntegerPelMv(mv: [number, number]): [number, number] {
  return [Math.round(mv[0] / 4) * 4, Math.round(mv[1] / 4) * 4];
}

export function qpelFraction(mv: [number, number]): { x: number; y: number } {
  return { x: ((mv[0] % 4) + 4) % 4, y: ((mv[1] % 4) + 4) % 4 };
}

export function isIntegerPelMv(mv: [number, number]): boolean {
  return mv[0] % 4 === 0 && mv[1] % 4 === 0;
}
