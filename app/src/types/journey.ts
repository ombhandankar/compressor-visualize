export type ProvenanceOrigin = 'fixture' | 'captured' | 'reproduced';

export interface LumaPreview {
  width: number;
  height: number;
  samples: number[];
}

export interface FrameRef {
  width: number;
  height: number;
  lumaPreview: LumaPreview;
  assetPath?: string;
}

export type RdCandidateStatus = 'selected' | 'evaluated' | 'pruned';

export interface RdCandidateRow {
  id: string;
  label: string;
  detail?: string;
  sad: number | null;
  satd: number | null;
  syntaxRate: number;
  residualRateEst: number;
  rateEstimate: number;
  rdCost: number;
  status: RdCandidateStatus;
  mv?: [number, number];
  mvd?: [number, number];
}

export interface RdCandidateTable {
  origin: 'reproduced' | 'captured';
  lambda: number;
  lambdaNote: string;
  rateModel: string;
  rateModelNote: string;
  distortionPrimary: 'sad' | 'satd';
  candidates: RdCandidateRow[];
}

export interface OfflineDistortionSurface {
  origin: 'reproduced' | 'captured';
  description?: string;
  referenceFrameIndex: number;
  referenceKind: 'post-deblock-recon';
  mvUnits: 'quarter-pel';
  /** MVP — center of the ±16 px teaching search window. */
  anchorMv: [number, number];
  offsetRange: {
    dx: [number, number];
    dy: [number, number];
  };
  dimensions: { width: 129; height: 129 };
  winnerMv?: [number, number];
  /** Row-major SAD over the offset grid (dy outer, dx inner). */
  sad: number[];
  satd: number[];
}

export interface JourneyBundle {
  schemaVersion: '1';
  bundleId: string;
  provenance: {
    origin: ProvenanceOrigin;
    sourceUrl?: string;
    sourceSha256?: string;
    bitstreamSha256?: string;
    x264Commit?: string;
    notes?: string;
  };
  encode: {
    profile: string;
    qp: number;
    width: number;
    height: number;
    chromaFormat: '420' | '422' | '444';
    commandLine?: string;
    normalizedParams?: string;
  };
  frames: {
    idrIndex: number;
    pIndex: number;
    idr: FrameRef;
    p: FrameRef;
  };
  protagonist: {
    mbAddress: number;
    mbX: number;
    mbY: number;
    partition: string;
    luma: number[];
    chroma: { cb: number[]; cr: number[] };
    skippedNeighborAddress?: number;
    mv?: [number, number];
    mvp?: [number, number];
    mvd?: [number, number];
    refIndex?: number;
    residualSad?: number;
    satd?: number;
    maxAbsResidual?: number;
  };
  evidence?: {
    uncompressedPayloadBits?: number;
  };
  assets?: Record<string, string>;
  offlineDistortionSurface?: OfflineDistortionSurface;
  rdCandidates?: RdCandidateTable;
}
