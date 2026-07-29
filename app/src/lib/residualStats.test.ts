import { describe, expect, it } from 'vitest';
import {
  amplifiedResidualBlock,
  residualDisplayValue,
  signedHistogram,
  unsignedHistogram,
} from './residualStats';

describe('residualStats', () => {
  it('counts unsigned luma bins', () => {
    const bins = unsignedHistogram([0, 0, 255, 128]);
    expect(bins[0]).toBe(2);
    expect(bins[128]).toBe(1);
    expect(bins[255]).toBe(1);
  });

  it('builds signed residual histogram', () => {
    const { bins, min, max } = signedHistogram([-2, -1, 0, 1, 2], -2, 2);
    expect(min).toBe(-2);
    expect(max).toBe(2);
    expect(bins).toEqual([1, 1, 1, 1, 1]);
  });

  it('amplifies around mid-gray zero', () => {
    expect(residualDisplayValue(0, 8)).toBe(128);
    expect(residualDisplayValue(13, 8)).toBe(232);
    expect(amplifiedResidualBlock([-1, 0, 1], 10)).toEqual([118, 128, 138]);
  });
});
