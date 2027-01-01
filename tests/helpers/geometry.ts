/**
 * Independent 3D-geometry model of the cube, used ONLY by tests and the table generator.
 * It never looks at the cubie tables, so agreement between the two is a real cross-check.
 *
 * Coordinates: x = right, y = up, z = front. Every sticker has a position (each in -1..1) and
 * an outward normal. Facelet index layout is documented in src/model/constants.ts.
 */
type Vec = readonly [number, number, number];

const FACE_NORMALS: Vec[] = [
  [0, 1, 0], // U
  [1, 0, 0], // R
  [0, 0, 1], // F
  [0, -1, 0], // D
  [-1, 0, 0], // L
  [0, 0, -1], // B
];

function stickerPos(face: number, r: number, c: number): Vec {
  switch (face) {
    case 0: return [c - 1, 1, r - 1]; // U
    case 1: return [1, 1 - r, 1 - c]; // R
    case 2: return [c - 1, 1 - r, 1]; // F
    case 3: return [c - 1, -1, 1 - r]; // D
    case 4: return [-1, 1 - r, c - 1]; // L
    default: return [1 - c, 1 - r, -1]; // B
  }
}

export const STICKERS: { pos: Vec; normal: Vec }[] = [];
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) STICKERS.push({ pos: stickerPos(f, r, c), normal: FACE_NORMALS[f] });
  }
}

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Rotate v by -90 degrees about axis n (= clockwise when looking at the cube from n's side). */
function rotCW(v: Vec, n: Vec): Vec {
  const c = cross(n, v);
  const d = dot(n, v);
  return [-c[0] + n[0] * d, -c[1] + n[1] * d, -c[2] + n[2] * d];
}

const key = (p: Vec, q: Vec) => `${p.join(',')}|${q.join(',')}`;
const INDEX = new Map<string, number>();
STICKERS.forEach((s, i) => INDEX.set(key(s.pos, s.normal), i));

interface GeoMove {
  axis: Vec; // clockwise direction is about this outward axis
  layer: 'face' | 'slice' | 'all';
}

/** Geometric definition of every base move (clockwise amount). */
export const GEO_MOVES: Record<string, GeoMove> = {
  U: { axis: [0, 1, 0], layer: 'face' },
  R: { axis: [1, 0, 0], layer: 'face' },
  F: { axis: [0, 0, 1], layer: 'face' },
  D: { axis: [0, -1, 0], layer: 'face' },
  L: { axis: [-1, 0, 0], layer: 'face' },
  B: { axis: [0, 0, -1], layer: 'face' },
  M: { axis: [-1, 0, 0], layer: 'slice' }, // follows L
  E: { axis: [0, -1, 0], layer: 'slice' }, // follows D
  S: { axis: [0, 0, 1], layer: 'slice' }, // follows F
  x: { axis: [1, 0, 0], layer: 'all' }, // follows R
  y: { axis: [0, 1, 0], layer: 'all' }, // follows U
  z: { axis: [0, 0, 1], layer: 'all' }, // follows F
};

/** Apply one clockwise base move to a 54-char facelet string using pure geometry. */
export function geoApply(facelets: string, base: string): string {
  const m = GEO_MOVES[base];
  const out = facelets.split('');
  STICKERS.forEach((s, i) => {
    const d = dot(s.pos, m.axis);
    const inLayer = m.layer === 'all' || (m.layer === 'face' ? d === 1 : d === 0);
    if (!inLayer) return;
    const j = INDEX.get(key(rotCW(s.pos, m.axis), rotCW(s.normal, m.axis)));
    if (j === undefined) throw new Error('geometry error');
    out[j] = facelets[i];
  });
  return out.join('');
}

/** Apply a move written like "R", "R'" or "R2". */
export function geoApplyMove(facelets: string, move: string): string {
  const base = move[0];
  const times = move.endsWith("'") ? 3 : move.endsWith('2') ? 2 : 1;
  let f = facelets;
  for (let i = 0; i < times; i++) f = geoApply(f, base);
  return f;
}

export const SOLVED_FACELETS = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
