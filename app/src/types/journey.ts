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
  };
  evidence?: {
    uncompressedPayloadBits?: number;
  };
  assets?: Record<string, string>;
}
