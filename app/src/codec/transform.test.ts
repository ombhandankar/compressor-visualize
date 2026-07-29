import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { residualBlock } from './residual';
import {
  countNonzeroCoefficients,
  extract4x4Blocks,
  forwardTransform16x16,
  forwardTransform4x4,
  inverseTransform16x16,
  inverseTransform4x4,
  transformBasis4x4,
} from './transform';

const fixtureDir = dirname(fileURLToPath(import.meta.url));

interface Mb189Fixture {
  lumaSource: number[];
  lumaPred: number[];
}

function loadFixture(): Mb189Fixture {
  return JSON.parse(readFileSync(join(fixtureDir, 'fixtures/mb189-pframe.json'), 'utf8')) as Mb189Fixture;
}

function maxAbsDiff(a: number[], b: number[]): number {
  let max = 0;
  for (let i = 0; i < a.length; i++) {
    max = Math.max(max, Math.abs(a[i] - b[i]));
  }
  return max;
}

describe('4×4 integer transform', () => {
  const fixture = loadFixture();
  const residual = residualBlock(fixture.lumaSource, fixture.lumaPred);

  it('round-trips a single 4×4 block within H.264 integer rounding', () => {
    const block = extract4x4Blocks(residual)[0];
    const coeffs = forwardTransform4x4(block);
    const reconstructed = inverseTransform4x4(coeffs, true);
    expect(maxAbsDiff(block, reconstructed)).toBeLessThanOrEqual(2);
  });

  it('round-trips the full 16×16 residual within integer rounding', () => {
    const coeffs = forwardTransform16x16(residual);
    const reconstructed = inverseTransform16x16(coeffs, true);
    expect(maxAbsDiff(residual, reconstructed)).toBeLessThanOrEqual(10);
  });

  it('produces stable MB 189 coefficient stats (live transform)', () => {
    const coeffs = forwardTransform16x16(residual);
    expect(countNonzeroCoefficients(coeffs)).toBe(249);
    expect(coeffs[0][0]).toBe(8);
    expect(coeffs[0][1]).toBe(-9);
  });

  it('basis patterns are nontrivial spatial templates', () => {
    const dc = transformBasis4x4(0, 0);
    const hf = transformBasis4x4(3, 3);
    expect(dc.some((v) => v !== 0)).toBe(true);
    expect(hf.some((v) => v !== 0)).toBe(true);
    expect(dc).not.toEqual(hf);
  });
});
