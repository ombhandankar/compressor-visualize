import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildOfflineDistortionSurface,
  winnerSurfaceIndex,
} from './distortion-surface';
import { predictInter16x16, paddedPlaneFromRaw } from './predict';
import { sad16x16, satd16x16 } from './metrics';

const fixtureDir = dirname(fileURLToPath(import.meta.url));

interface SurfaceInput {
  width: number;
  height: number;
  mbPixelX: number;
  mbPixelY: number;
  mv: [number, number];
  mvp: [number, number];
  lumaSource: number[];
  residualSad?: number;
  satd?: number;
}

function loadPlane(path: string, byteLength: number): Uint8Array {
  const buf = readFileSync(path);
  expect(buf.length).toBe(byteLength);
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

function loadInput(): { input: SurfaceInput; refLumaPath: string } {
  const inputJson = process.env.SURFACE_INPUT_JSON;
  const refPath = process.env.SURFACE_REF_LUMA;
  if (inputJson && refPath) {
    return {
      input: JSON.parse(readFileSync(inputJson, 'utf8')) as SurfaceInput,
      refLumaPath: refPath,
    };
  }
  const input = JSON.parse(
    readFileSync(join(fixtureDir, 'fixtures/mb189-pframe.json'), 'utf8'),
  ) as SurfaceInput;
  return {
    input,
    refLumaPath: join(fixtureDir, 'fixtures/ref-frame0-luma.bin'),
  };
}

function dummyChroma(w: number, h: number) {
  return paddedPlaneFromRaw(new Uint8Array(w * h), w, h);
}

describe('offline distortion surface (MB 189)', () => {
  const { input, refLumaPath } = loadInput();
  const refLuma = paddedPlaneFromRaw(
    loadPlane(refLumaPath, input.width * input.height),
    input.width,
    input.height,
  );
  const chromaW = input.width / 2;
  const chromaH = input.height / 2;
  const refCb = dummyChroma(chromaW, chromaH);
  const refCr = dummyChroma(chromaW, chromaH);

  it('matches x264 winner MV distortion (single cell parity)', () => {
    const pred = predictInter16x16(
      refLuma,
      refCb,
      refCr,
      input.mbPixelX,
      input.mbPixelY,
      { x: input.mv[0], y: input.mv[1] },
    );
    if (input.residualSad !== undefined) {
      expect(sad16x16(input.lumaSource, pred.luma)).toBe(input.residualSad);
    }
    if (input.satd !== undefined) {
      expect(satd16x16(input.lumaSource, pred.luma)).toBe(input.satd);
    }
  });

  it('generates 129×129 surface when GENERATE_SURFACE_OUT is set', () => {
    const out = process.env.GENERATE_SURFACE_OUT;
    if (!out) return;

    const surface = buildOfflineDistortionSurface({
      refLuma: loadPlane(refLumaPath, input.width * input.height),
      width: input.width,
      height: input.height,
      mbPixelX: input.mbPixelX,
      mbPixelY: input.mbPixelY,
      lumaSource: input.lumaSource,
      anchorMv: input.mvp,
      winnerMv: input.mv,
    });

    expect(surface.sad).toHaveLength(129 * 129);
    expect(surface.satd).toHaveLength(129 * 129);
    const idx = winnerSurfaceIndex(input.mvp, input.mv);
    if (input.residualSad !== undefined) {
      expect(surface.sad[idx]).toBe(input.residualSad);
    }
    writeFileSync(out, `${JSON.stringify(surface)}\n`);
  }, 600_000);
});
