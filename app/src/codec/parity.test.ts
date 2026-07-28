import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  maxAbsResidual,
  paddedPlaneFromRaw,
  predictInter16x16,
  residualBlock,
  sad16x16,
  satd16x16,
} from './index';

const fixtureDir = dirname(fileURLToPath(import.meta.url));

interface Mb189Fixture {
  width: number;
  height: number;
  mbPixelX: number;
  mbPixelY: number;
  mv: [number, number];
  lumaSource: number[];
  lumaPred: number[];
  chromaCbSource: number[];
  chromaCrSource: number[];
  chromaCbPred: number[];
  chromaCrPred: number[];
  residualSad: number;
  satd: number;
  maxAbsResidual: number;
}

function loadFixture(): Mb189Fixture {
  return JSON.parse(
    readFileSync(join(fixtureDir, 'fixtures/mb189-pframe.json'), 'utf8'),
  ) as Mb189Fixture;
}

function loadPlane(name: string, byteLength: number): Uint8Array {
  const buf = readFileSync(join(fixtureDir, `fixtures/${name}`));
  expect(buf.length).toBe(byteLength);
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

describe('codec-math parity (MB 189 P-frame)', () => {
  const fixture = loadFixture();
  const chromaW = fixture.width / 2;
  const chromaH = fixture.height / 2;

  const refLuma = paddedPlaneFromRaw(
    loadPlane('ref-frame0-luma.bin', fixture.width * fixture.height),
    fixture.width,
    fixture.height,
  );
  const refCb = paddedPlaneFromRaw(
    loadPlane('ref-frame0-cb.bin', chromaW * chromaH),
    chromaW,
    chromaH,
  );
  const refCr = paddedPlaneFromRaw(
    loadPlane('ref-frame0-cr.bin', chromaW * chromaH),
    chromaW,
    chromaH,
  );

  const prediction = predictInter16x16(
    refLuma,
    refCb,
    refCr,
    fixture.mbPixelX,
    fixture.mbPixelY,
    { x: fixture.mv[0], y: fixture.mv[1] },
  );

  it('matches x264 luma prediction exactly', () => {
    expect(prediction.luma).toEqual(fixture.lumaPred);
  });

  it('matches x264 chroma prediction (traced 8×4 region)', () => {
    // mbtrace stores zeros in the second chroma half; compare the traced 32 samples.
    expect(prediction.chromaCb.slice(0, 32)).toEqual(fixture.chromaCbPred.slice(0, 32));
    expect(prediction.chromaCr.slice(0, 32)).toEqual(fixture.chromaCrPred.slice(0, 32));
  });

  it('residual identity matches capture gate', () => {
    const residual = residualBlock(fixture.lumaSource, prediction.luma);
    expect(maxAbsResidual(residual)).toBe(fixture.maxAbsResidual);
    expect(sad16x16(fixture.lumaSource, prediction.luma)).toBe(fixture.residualSad);
  });

  it('SAD and SATD agree with x264 metrics on source vs prediction', () => {
    expect(sad16x16(fixture.lumaSource, fixture.lumaPred)).toBe(fixture.residualSad);
    expect(satd16x16(fixture.lumaSource, fixture.lumaPred)).toBe(fixture.satd);
  });
});
