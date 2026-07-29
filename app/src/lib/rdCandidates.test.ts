import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { paddedPlaneFromRaw } from '../codec';
import {
  buildReproducedRdCandidates,
  estimateSyntaxRateBits,
  lambdaForQp,
  rdCost,
} from './rdCandidates';

const fixtureDir = dirname(fileURLToPath(import.meta.url));

function loadRefPlanes() {
  const width = 352;
  const height = 288;
  const refRaw = readFileSync(join(fixtureDir, '../codec/fixtures/ref-frame0-luma.bin'));
  const refLuma = paddedPlaneFromRaw(new Uint8Array(refRaw.buffer, refRaw.byteOffset, refRaw.byteLength), width, height);
  const chroma = paddedPlaneFromRaw(new Uint8Array((width / 2) * (height / 2)), width / 2, height / 2);
  return { refLuma, refCb: chroma, refCr: chroma };
}

describe('rdCandidates', () => {
  const bundle = JSON.parse(
    readFileSync(join(fixtureDir, '../../public/data/captured/journey.json'), 'utf8'),
  );
  const planes = loadRefPlanes();

  it('uses teaching lambda at QP 28', () => {
    expect(lambdaForQp(28)).toBe(141);
  });

  it('winner has lowest SATD among evaluated inter candidates', () => {
    const table = buildReproducedRdCandidates(bundle, planes.refLuma, planes.refCb, planes.refCr);
    const evaluated = table.candidates.filter((c) => c.status !== 'pruned' && c.satd !== null);
    const winner = evaluated.find((c) => c.status === 'selected');
    expect(winner?.satd).toBe(935);
    for (const row of evaluated) {
      if (row.id !== 'winner') {
        expect(row.satd!).toBeGreaterThan(winner!.satd!);
      }
    }
  });

  it('marks x264 winner selected with captured distortion', () => {
    const table = buildReproducedRdCandidates(bundle, planes.refLuma, planes.refCb, planes.refCr);
    const winner = table.candidates.find((c) => c.id === 'winner');
    expect(winner?.status).toBe('selected');
    expect(winner?.sad).toBe(758);
    expect(winner?.satd).toBe(935);
    expect(winner?.mv).toEqual([-32, 3]);
  });

  it('x264 winner is marked selected even when toy J favors MVP', () => {
    const table = buildReproducedRdCandidates(bundle, planes.refLuma, planes.refCb, planes.refCr);
    const winner = table.candidates.find((c) => c.id === 'winner')!;
    const mvp = table.candidates.find((c) => c.id === 'mvp-inter')!;
    expect(winner.status).toBe('selected');
    // Toy model omits trellis coeff estimates — MVP can look cheaper on J.
    expect(mvp.rdCost).toBeLessThan(winner.rdCost);
    expect(rdCost(winner.satd!, winner.rateEstimate, table.lambda)).toBe(winner.rdCost);
  });

  it('skip syntax rate is minimal', () => {
    expect(estimateSyntaxRateBits('skip')).toBe(1);
    expect(estimateSyntaxRateBits('P_L0_16x16', [3, -1])).toBeGreaterThan(estimateSyntaxRateBits('P_L0_16x16', [0, 0]));
  });
});
