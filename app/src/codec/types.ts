/** Padded luma or chroma plane used for motion compensation. */
export interface PaddedPlane {
  width: number;
  height: number;
  stride: number;
  pad: number;
  samples: Uint8Array;
}

export interface MotionVector {
  x: number;
  y: number;
}

export interface Block16x16 {
  samples: number[];
}
