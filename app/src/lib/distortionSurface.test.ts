import { describe, expect, it } from 'vitest';
import {
  mvFromSurfaceOffset,
  nearestIntegerPelMv,
  qpelFraction,
  surfaceIndexFromOffset,
  surfaceOffsetFromMv,
} from './distortionSurface';

describe('distortion surface coordinates', () => {
  const anchor: [number, number] = [-35, 4];
  const winner: [number, number] = [-32, 3];

  it('maps winner MV to expected grid index', () => {
    const { dx, dy } = surfaceOffsetFromMv(anchor, winner);
    expect(dx).toBe(3);
    expect(dy).toBe(-1);
    expect(surfaceIndexFromOffset(dx, dy)).toBe((dy + 64) * 129 + (dx + 64));
  });

  it('round-trips offset through absolute MV', () => {
    const offset = surfaceOffsetFromMv(anchor, winner);
    expect(mvFromSurfaceOffset(anchor, offset.dx, offset.dy)).toEqual(winner);
  });

  it('nearest integer-pel rounds fractional winner on Y', () => {
    expect(nearestIntegerPelMv(winner)).toEqual([-32, 4]);
    expect(qpelFraction(winner)).toEqual({ x: 0, y: 3 });
  });
});
