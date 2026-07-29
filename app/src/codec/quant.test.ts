import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { inverseTransform16x16, forwardTransform16x16 } from './transform';
import {
  countNonzeroLevels,
  forwardQuant16x16,
  inverseQuant16x16,
  inverseQuant4x4,
} from './quant';
import { residualBlock } from './residual';

const fixtureDir = dirname(fileURLToPath(import.meta.url));

interface Mb189Fixture {
  lumaSource: number[];
  lumaPred: number[];
}

function loadFixture(): Mb189Fixture {
  return JSON.parse(readFileSync(join(fixtureDir, 'fixtures/mb189-pframe.json'), 'utf8')) as Mb189Fixture;
}

function sad(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum;
}

describe('H.264 4×4 quantization', () => {
  const fixture = loadFixture();
  const residual = residualBlock(fixture.lumaSource, fixture.lumaPred);
  const coeffBlocks = forwardTransform16x16(residual);

  it('reduces nonzero count at higher QP', () => {
    const at28 = countNonzeroLevels(forwardQuant16x16(coeffBlocks, 28));
    const at40 = countNonzeroLevels(forwardQuant16x16(coeffBlocks, 40));
    expect(at40).toBeLessThan(at28);
  });

  it('inverse quant restores magnitude for a nonzero level', () => {
    const dequant = inverseQuant4x4([3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 28);
    expect(dequant[0]).not.toBe(0);
  });

  it('MB 189 at encode QP 28 yields sparse levels vs transform coeffs', () => {
    const levels = forwardQuant16x16(coeffBlocks, 28);
    const nonzeroLevels = countNonzeroLevels(levels);
    expect(nonzeroLevels).toBeLessThan(249);
    expect(nonzeroLevels).toBeGreaterThan(0);
  });

  it('quantization increases spatial error monotonically at extreme QPs', () => {
    const recon28 = inverseTransform16x16(inverseQuant16x16(forwardQuant16x16(coeffBlocks, 28), 28));
    const recon44 = inverseTransform16x16(inverseQuant16x16(forwardQuant16x16(coeffBlocks, 44), 44));
    expect(sad(residual, recon44)).toBeGreaterThanOrEqual(sad(residual, recon28));
  });
});
