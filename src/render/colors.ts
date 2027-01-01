import type { Face } from '../model/types';

/** Model colour letter -> sticker colour. Standard scheme: white up, green front. */
export type Scheme = Record<Face, number>;

export const DEFAULT_SCHEME: Scheme = {
  U: 0xf5f5f5, // white
  R: 0xd62839, // red
  F: 0x1faa59, // green
  D: 0xffd23f, // yellow
  L: 0xff7b1c, // orange
  B: 0x2563eb, // blue
};

export const BODY_COLOR = 0x0b0c10;
