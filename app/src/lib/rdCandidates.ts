import { predictInter16x16, sad16x16, satd16x16 } from '../codec';
import type { PaddedPlane } from '../codec';
import type { JourneyBundle, RdCandidateTable, RdCandidateRow } from '../types/journey';
import { formatMv, surfaceMetricValue, surfaceOffsetFromMv } from './distortionSurface';

export const TOY_RATE_MODEL_ID = 'toy-syntax-residual-v1';
export const TOY_RATE_MODEL_NOTE =
  'Teaching estimate: mode + MVD syntax bits plus a residual proxy (SATD ÷ 20). Not CABAC bit counts.';

/** λ scale aligned with x264-style SATD RDO at a given QP (intuition only). */
export function lambdaForQp(qp: number): number {
  return Math.round(3.5 * 2 ** ((qp - 12) / 3));
}

function uexpGolombBits(value: number): number {
  const a = Math.abs(value);
  if (a === 0) return 1;
  if (a === 1) return 3;
  return 2 * Math.floor(Math.log2(a + 1)) + 1;
}

export function estimateSyntaxRateBits(mode: 'skip' | 'P_L0_16x16' | 'P_L0_8x8' | 'I_16x16', mvd?: [number, number]): number {
  const overhead: Record<typeof mode, number> = {
    skip: 1,
    P_L0_16x16: 5,
    P_L0_8x8: 9,
    I_16x16: 11,
  };
  if (!mvd || mode === 'skip') return overhead[mode];
  return overhead[mode] + uexpGolombBits(mvd[0]) + uexpGolombBits(mvd[1]);
}

export function estimateResidualRateBits(satd: number): number {
  return Math.max(1, Math.round(satd / 20));
}

export function rdCost(distortion: number, rateBits: number, lambda: number): number {
  return Math.round(distortion + lambda * rateBits);
}

function distortionForMv(
  bundle: JourneyBundle,
  refLuma: PaddedPlane,
  refCb: PaddedPlane,
  refCr: PaddedPlane,
  mv: [number, number],
): { sad: number; satd: number } {
  const p = bundle.protagonist;
  const source = p.luma;
  const pred = predictInter16x16(refLuma, refCb, refCr, p.mbX, p.mbY, { x: mv[0], y: mv[1] });
  return { sad: sad16x16(source, pred.luma), satd: satd16x16(source, pred.luma) };
}

function rowFromMv(
  id: string,
  label: string,
  detail: string | undefined,
  mode: 'skip' | 'P_L0_16x16',
  mv: [number, number],
  mvd: [number, number],
  metrics: { sad: number; satd: number },
  status: RdCandidateRow['status'],
  lambda: number,
): RdCandidateRow {
  const syntaxRate = estimateSyntaxRateBits(mode, mode === 'skip' ? undefined : mvd);
  const residualRateEst = estimateResidualRateBits(metrics.satd);
  const rateEstimate = syntaxRate + residualRateEst;
  return {
    id,
    label,
    detail,
    sad: metrics.sad,
    satd: metrics.satd,
    syntaxRate,
    residualRateEst,
    rateEstimate,
    rdCost: rdCost(metrics.satd, rateEstimate, lambda),
    status,
    mv,
    mvd: mode === 'skip' ? [0, 0] : mvd,
  };
}

function prunedRow(
  id: string,
  label: string,
  detail: string,
  mode: 'P_L0_8x8' | 'I_16x16',
  lambda: number,
): RdCandidateRow {
  const syntaxRate = estimateSyntaxRateBits(mode);
  const residualRateEst = mode === 'I_16x16' ? 80 : 40;
  const rateEstimate = syntaxRate + residualRateEst;
  return {
    id,
    label,
    detail,
    sad: null,
    satd: null,
    syntaxRate,
    residualRateEst,
    rateEstimate,
    rdCost: rdCost(mode === 'I_16x16' ? 4000 : 2000, rateEstimate, lambda),
    status: 'pruned',
  };
}

export function buildReproducedRdCandidates(
  bundle: JourneyBundle,
  refLuma: PaddedPlane,
  refCb: PaddedPlane,
  refCr: PaddedPlane,
): RdCandidateTable {
  const p = bundle.protagonist;
  const mvp = p.mvp ?? bundle.offlineDistortionSurface?.anchorMv;
  const winnerMv = p.mv ?? bundle.offlineDistortionSurface?.winnerMv;
  if (!mvp || !winnerMv) {
    throw new Error('RD table requires MVP and winner MV in bundle.');
  }

  const lambda = lambdaForQp(bundle.encode.qp);
  const skipMv: [number, number] = [0, 0];
  const skipMetrics = distortionForMv(bundle, refLuma, refCb, refCr, skipMv);

  let mvpMetrics: { sad: number; satd: number };
  const surface = bundle.offlineDistortionSurface;
  if (surface) {
    const atMvp = surfaceOffsetFromMv(mvp, mvp);
    mvpMetrics = {
      sad: surfaceMetricValue(surface, 'sad', atMvp.dx, atMvp.dy),
      satd: surfaceMetricValue(surface, 'satd', atMvp.dx, atMvp.dy),
    };
  } else {
    mvpMetrics = distortionForMv(bundle, refLuma, refCb, refCr, mvp);
  }

  const winnerMetrics =
    p.residualSad !== undefined && p.satd !== undefined
      ? { sad: p.residualSad, satd: p.satd }
      : distortionForMv(bundle, refLuma, refCb, refCr, winnerMv);

  const mvd: [number, number] = p.mvd ?? [winnerMv[0] - mvp[0], winnerMv[1] - mvp[1]];
  const skipNeighbor = p.skippedNeighborAddress;

  const candidates: RdCandidateRow[] = [
    rowFromMv(
      'skip',
      'P_skip',
      skipNeighbor !== undefined
        ? `Copy reference at zero MV (left neighbor MB ${skipNeighbor} was skip)`
        : 'Copy reference at zero MV',
      'skip',
      skipMv,
      [0, 0],
      skipMetrics,
      'evaluated',
      lambda,
    ),
    rowFromMv(
      'mvp-inter',
      'P_L0_16x16 @ MVP',
      `MV ${formatMv(mvp)} · MVD (0, 0)`,
      'P_L0_16x16',
      mvp,
      [0, 0],
      mvpMetrics,
      'evaluated',
      lambda,
    ),
    rowFromMv(
      'winner',
      'P_L0_16x16 (x264)',
      `MV ${formatMv(winnerMv)} · MVD ${formatMv(mvd)}`,
      'P_L0_16x16',
      winnerMv,
      mvd,
      winnerMetrics,
      'selected',
      lambda,
    ),
    prunedRow(
      'p8x8',
      'P_L0_8x8',
      'Partition cost exceeds 16×16 benefit at this QP — not fully evaluated',
      'P_L0_8x8',
      lambda,
    ),
    prunedRow(
      'i16',
      'I_16x16',
      'Intra modes pruned after inter search looked promising',
      'I_16x16',
      lambda,
    ),
  ];

  return {
    origin: 'reproduced',
    lambda,
    lambdaNote: `λ ≈ 3.5 × 2^((QP−12)/3) at QP ${bundle.encode.qp}`,
    rateModel: TOY_RATE_MODEL_ID,
    rateModelNote: TOY_RATE_MODEL_NOTE,
    distortionPrimary: 'satd',
    candidates,
  };
}

export function resolveRdCandidateTable(
  bundle: JourneyBundle,
  refLuma: PaddedPlane,
  refCb: PaddedPlane,
  refCr: PaddedPlane,
): RdCandidateTable {
  if (bundle.rdCandidates) return bundle.rdCandidates;
  return buildReproducedRdCandidates(bundle, refLuma, refCb, refCr);
}
