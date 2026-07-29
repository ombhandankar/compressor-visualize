import {
  countNonzeroCoefficients,
  countNonzeroLevels,
  forwardQuant16x16,
  forwardTransform16x16,
  inverseQuant16x16,
  inverseTransform16x16,
  predictInter16x16,
  residualBlock,
  sad16x16,
  type Block4x4,
} from '../codec';
import type { RefPlanes } from '../hooks/useRefPlanes';
import type { JourneyBundle } from '../types/journey';

export interface TransformStats {
  nonzeroCoeffs: number;
  totalCoeffs: number;
}

export interface QuantizationStats extends TransformStats {
  qp: number;
  nonzeroLevels: number;
  quantErrorSad: number;
  maxQuantError: number;
}

function computeResidual(bundle: JourneyBundle, planes: RefPlanes): number[] | null {
  const p = bundle.protagonist;
  const winnerMv = p.mv ?? bundle.offlineDistortionSurface?.winnerMv;
  if (!winnerMv) return null;

  const pred = predictInter16x16(
    planes.refLuma,
    planes.refCb,
    planes.refCr,
    p.mbX,
    p.mbY,
    { x: winnerMv[0], y: winnerMv[1] },
  );
  return residualBlock(p.luma, pred.luma);
}

export function computeTransformStats(bundle: JourneyBundle, planes: RefPlanes): TransformStats | null {
  const residual = computeResidual(bundle, planes);
  if (!residual) return null;
  const coeffBlocks = forwardTransform16x16(residual);

  return {
    nonzeroCoeffs: countNonzeroCoefficients(coeffBlocks),
    totalCoeffs: coeffBlocks.length * 16,
  };
}

export function computeQuantizationStats(
  bundle: JourneyBundle,
  planes: RefPlanes,
  qp: number,
): QuantizationStats | null {
  const residual = computeResidual(bundle, planes);
  if (!residual) return null;

  const coeffBlocks = forwardTransform16x16(residual);
  const levelBlocks = forwardQuant16x16(coeffBlocks, qp);
  const dequantBlocks = inverseQuant16x16(levelBlocks, qp);
  const reconstructed = inverseTransform16x16(dequantBlocks);

  const quantError = residual.map((value, index) => value - reconstructed[index]);
  let maxQuantError = 0;
  for (const value of quantError) {
    maxQuantError = Math.max(maxQuantError, Math.abs(value));
  }

  return {
    qp,
    nonzeroCoeffs: countNonzeroCoefficients(coeffBlocks),
    totalCoeffs: coeffBlocks.length * 16,
    nonzeroLevels: countNonzeroLevels(levelBlocks),
    quantErrorSad: sad16x16(residual, reconstructed),
    maxQuantError,
  };
}

export interface QuantizationAnalysis {
  residual: number[];
  coeffBlocks: Block4x4[];
  levelBlocks: Block4x4[];
  dequantBlocks: Block4x4[];
  reconstructed: number[];
  quantError: number[];
  maxResidualAbs: number;
  maxCoeffAbs: number;
  maxLevelAbs: number;
  nonzeroCoeffs: number;
  nonzeroLevels: number;
  quantErrorSad: number;
  maxQuantError: number;
}

export function analyzeQuantization(
  bundle: JourneyBundle,
  planes: RefPlanes,
  qp: number,
): QuantizationAnalysis | null {
  const residual = computeResidual(bundle, planes);
  if (!residual) return null;

  const coeffBlocks = forwardTransform16x16(residual);
  const levelBlocks = forwardQuant16x16(coeffBlocks, qp);
  const dequantBlocks = inverseQuant16x16(levelBlocks, qp);
  const reconstructed = inverseTransform16x16(dequantBlocks);
  const quantError = residual.map((value, index) => value - reconstructed[index]);

  let maxCoeffAbs = 0;
  let maxLevelAbs = 0;
  let maxQuantError = 0;
  for (const block of coeffBlocks) {
    for (const value of block) maxCoeffAbs = Math.max(maxCoeffAbs, Math.abs(value));
  }
  for (const block of levelBlocks) {
    for (const value of block) maxLevelAbs = Math.max(maxLevelAbs, Math.abs(value));
  }
  for (const value of quantError) {
    maxQuantError = Math.max(maxQuantError, Math.abs(value));
  }

  return {
    residual,
    coeffBlocks,
    levelBlocks,
    dequantBlocks,
    reconstructed,
    quantError,
    maxResidualAbs: Math.max(...residual.map((v) => Math.abs(v)), 1),
    maxCoeffAbs: Math.max(maxCoeffAbs, 1),
    maxLevelAbs: Math.max(maxLevelAbs, 1),
    nonzeroCoeffs: countNonzeroCoefficients(coeffBlocks),
    nonzeroLevels: countNonzeroLevels(levelBlocks),
    quantErrorSad: sad16x16(residual, reconstructed),
    maxQuantError,
  };
}
