import type { BaseMove, Move } from '../model/types';

export type Vec3 = readonly [number, number, number];

const FACE_NORMALS: readonly Vec3[] = [
  [0, 1, 0], // U
  [1, 0, 0], // R
  [0, 0, 1], // F
  [0, -1, 0], // D
  [-1, 0, 0], // L
  [0, 0, -1], // B
];

function gridPos3(face: number, r: number, c: number): Vec3 {
  switch (face) {
    case 0: return [c - 1, 1, r - 1];
    case 1: return [1, 1 - r, 1 - c];
    case 2: return [c - 1, 1 - r, 1];
    case 3: return [c - 1, -1, 1 - r];
    case 4: return [-1, 1 - r, c - 1];
    default: return [1 - c, 1 - r, -1];
  }
}

export const C2 = 0.65;

function gridPos2(face: number, r: number, c: number): Vec3 {
  switch (face) {
    case 0: return [c === 0 ? -C2 : C2, C2, r === 0 ? -C2 : C2]; // U
    case 1: return [C2, r === 0 ? C2 : -C2, c === 0 ? C2 : -C2]; // R
    case 2: return [c === 0 ? -C2 : C2, r === 0 ? C2 : -C2, C2]; // F
    case 3: return [c === 0 ? -C2 : C2, -C2, r === 0 ? C2 : -C2]; // D
    case 4: return [-C2, r === 0 ? C2 : -C2, c === 0 ? -C2 : C2]; // L
    default: return [c === 0 ? C2 : -C2, r === 0 ? C2 : -C2, -C2]; // B
  }
}

export interface StickerSlot {
  pos: Vec3;
  normal: Vec3;
}

/** 3x3: 54 sticker slots */
export const FACELET_LAYOUT_3X3: readonly StickerSlot[] = (() => {
  const out: StickerSlot[] = [];
  for (let f = 0; f < 6; f++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) out.push({ pos: gridPos3(f, r, c), normal: FACE_NORMALS[f] });
    }
  }
  return out;
})();

/** 2x2: 24 sticker slots (using corner slots) */
export const FACELET_LAYOUT_2X2: readonly StickerSlot[] = (() => {
  const out: StickerSlot[] = [];
  for (let f = 0; f < 6; f++) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        out.push({ pos: gridPos2(f, r, c), normal: FACE_NORMALS[f] });
      }
    }
  }
  return out;
})();

// Backward compatibility alias for 3x3 tests
export const FACELET_LAYOUT = FACELET_LAYOUT_3X3;

/** The 26 cubies for 3x3 */
export const CUBIE_POSITIONS_3X3: readonly Vec3[] = (() => {
  const out: Vec3[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) if (x || y || z) out.push([x, y, z]);
    }
  }
  return out;
})();

/** The 8 corner cubies for 2x2 */
export const CUBIE_POSITIONS_2X2: readonly Vec3[] = (() => {
  const out: Vec3[] = [];
  for (const x of [-C2, C2]) {
    for (const y of [-C2, C2]) {
      for (const z of [-C2, C2]) {
        out.push([x, y, z]);
      }
    }
  }
  return out;
})();

// Backward compatibility alias
export const CUBIE_POSITIONS = CUBIE_POSITIONS_3X3;

export const posKey = (p: Vec3): string => `${p[0]},${p[1]},${p[2]}`;

export interface TurnSpec {
  axis: Vec3;
  layer: 'face' | 'slice' | 'all';
}

export const TURN_SPECS: Record<BaseMove, TurnSpec> = {
  U: { axis: [0, 1, 0], layer: 'face' },
  D: { axis: [0, -1, 0], layer: 'face' },
  R: { axis: [1, 0, 0], layer: 'face' },
  L: { axis: [-1, 0, 0], layer: 'face' },
  F: { axis: [0, 0, 1], layer: 'face' },
  B: { axis: [0, 0, -1], layer: 'face' },
  M: { axis: [-1, 0, 0], layer: 'slice' },
  E: { axis: [0, -1, 0], layer: 'slice' },
  S: { axis: [0, 0, 1], layer: 'slice' },
  x: { axis: [1, 0, 0], layer: 'all' },
  y: { axis: [0, 1, 0], layer: 'all' },
  z: { axis: [0, 0, 1], layer: 'all' },
};

export function inLayer(base: BaseMove, pos: Vec3, size: 2 | 3 = 3): boolean {
  const { axis, layer } = TURN_SPECS[base];
  if (layer === 'all') return true;
  if (size === 2) {
    if (layer === 'slice') return false;
    const d = pos[0] * axis[0] + pos[1] * axis[1] + pos[2] * axis[2];
    return d > 0.1;
  }
  const d = pos[0] * axis[0] + pos[1] * axis[1] + pos[2] * axis[2];
  return layer === 'face' ? d === 1 : d === 0;
}

export interface Turn {
  base: BaseMove;
  axis: Vec3;
  angle: number;
}

export function turnOf(move: Move): Turn {
  const base = move[0] as BaseMove;
  const angle = move.endsWith("'") ? Math.PI / 2 : move.endsWith('2') ? -Math.PI : -Math.PI / 2;
  return { base, axis: TURN_SPECS[base].axis, angle };
}
