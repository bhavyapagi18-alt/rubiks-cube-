import {
  CENTER_FACELETS,
  CORNER_COLORS,
  CORNER_FACELETS,
  CORNER_NAMES,
  DEFAULT_COLOR_NAMES,
  EDGE_COLORS,
  EDGE_FACELETS,
  EDGE_NAMES,
  FACELET24_TO_54,
  FACES,
  OPPOSITE,
  type Face,
} from './constants';
import { identifyCorner, identifyEdge, isFaceLetter, parseFaceletsUnchecked, toFacelets } from './facelets';
import { BASE_TABLES, SOLVED_STATE, compose } from './moves';
import type { CubeError, CubeState } from './types';

export type ColorNames = Record<Face, string>;

/** 0 = even permutation, 1 = odd. */
export function parityOf(p: readonly number[]): 0 | 1 {
  const seen = new Array<boolean>(p.length).fill(false);
  let cycles = 0;
  for (let i = 0; i < p.length; i++) {
    if (seen[i]) continue;
    cycles++;
    for (let j = i; !seen[j]; j = p[j]) seen[j] = true;
  }
  return ((p.length - cycles) % 2) as 0 | 1;
}

const isPermutation = (p: readonly number[], n: number) =>
  p.length === n && new Set(p).size === n && p.every((v) => Number.isInteger(v) && v >= 0 && v < n);

/** The 24 legal centre arrangements = every orientation reachable by whole-cube rotations. */
const LEGAL_CENTERS: Set<string> = (() => {
  const seen = new Set<string>([SOLVED_STATE.centers.join('')]);
  let frontier: CubeState[] = [SOLVED_STATE];
  while (frontier.length) {
    const next: CubeState[] = [];
    for (const s of frontier) {
      for (const r of ['x', 'y', 'z'] as const) {
        const n = compose(s, BASE_TABLES[r]);
        const k = n.centers.join('');
        if (!seen.has(k)) {
          seen.add(k);
          next.push(n);
        }
      }
    }
    frontier = next;
  }
  return seen;
})();

/**
 * Whole-cube checks that need no stickers: permutations valid, twist sum, flip sum, parity.
 * `size` 2 skips the edge checks (a 2x2 has no edges).
 */
export function validateState(state: CubeState, size: 2 | 3 = 3): CubeError[] {
  const errors: CubeError[] = [];
  if (!isPermutation(state.cp, 8) || (size === 3 && !isPermutation(state.ep, 12))) {
    return [{ code: 'permutation', message: 'Some pieces are missing or used twice.' }];
  }
  const twistSum = state.co.reduce((a, b) => a + b, 0) % 3;
  if (twistSum !== 0) {
    errors.push({
      code: 'corner-twist',
      message:
        'One corner is twisted in place: all its colours are right but rotated. Check the highlighted corners.',
      cubies: state.co.flatMap((t, i) => (t ? [{ type: 'corner' as const, position: i }] : [])),
    });
  }
  if (size === 3) {
    const flipSum = state.eo.reduce((a, b) => a + b, 0) % 2;
    if (flipSum !== 0) {
      errors.push({
        code: 'edge-flip',
        message: 'One edge is flipped: its two colours are swapped. Check the highlighted edges.',
        cubies: state.eo.flatMap((f, i) => (f ? [{ type: 'edge' as const, position: i }] : [])),
      });
    }
    // Centres take part in parity: slice moves and rotations permute centres as well.
    const parity = (parityOf(state.cp) + parityOf(state.ep) + parityOf(state.centers)) % 2;
    if (parity !== 0) {
      errors.push({
        code: 'parity',
        message: 'Two edges are swapped (or two corners are swapped). Swap two pieces to fix it.',
      });
    }
  }
  return errors;
}

/* ----------------------------- sticker-level analysis ----------------------------- */

export interface AnalysisResult {
  /** The state, only when there are NO errors. Never hand anything else to a solver. */
  state: CubeState | null;
  errors: CubeError[];
}

const list = (cols: readonly string[], names: (c: string) => string) => cols.map(names).join(' + ');

function checkCorners(f: readonly string[], nameOf: (c: string) => string, errors: CubeError[]): void {
  const used = new Map<number, number>(); // piece -> position
  for (let pos = 0; pos < 8; pos++) {
    const s = CORNER_FACELETS[pos].map((k) => f[k]) as [string, string, string];
    const where = [{ type: 'corner' as const, position: pos }];
    const id = identifyCorner(s);
    if (id) {
      const prev = used.get(id.piece);
      if (prev !== undefined) {
        errors.push({
          code: 'corner-duplicate',
          message: `The ${list(CORNER_COLORS[id.piece], nameOf)} corner is used twice (${CORNER_NAMES[prev]} and ${CORNER_NAMES[pos]}).`,
          cubies: [{ type: 'corner', position: prev }, ...where],
        });
      } else used.set(id.piece, pos);
      continue;
    }
    const where3 = `The ${CORNER_NAMES[pos]} corner (${list(s, nameOf)})`;
    let message: string;
    if (new Set(s).size < 3) {
      message = `${where3} repeats a colour. A corner always has 3 different colours.`;
    } else if (s.some((c) => s.includes(OPPOSITE[c as Face]))) {
      message = `${where3} has opposite colours together. No corner with ${list(s, nameOf)} exists.`;
    } else {
      message = `${where3} exists on a real cube only in the mirrored order. Swap two of its stickers.`;
    }
    errors.push({ code: 'corner-invalid', message, cubies: where });
  }
}

function checkEdges(f: readonly string[], nameOf: (c: string) => string, errors: CubeError[]): void {
  const used = new Map<number, number>();
  for (let pos = 0; pos < 12; pos++) {
    const s = EDGE_FACELETS[pos].map((k) => f[k]) as [string, string];
    const where = [{ type: 'edge' as const, position: pos }];
    const id = identifyEdge(s);
    if (id) {
      const prev = used.get(id.piece);
      if (prev !== undefined) {
        errors.push({
          code: 'edge-duplicate',
          message: `The ${list(EDGE_COLORS[id.piece], nameOf)} edge is used twice (${EDGE_NAMES[prev]} and ${EDGE_NAMES[pos]}).`,
          cubies: [{ type: 'edge', position: prev }, ...where],
        });
      } else used.set(id.piece, pos);
      continue;
    }
    const where2 = `The ${EDGE_NAMES[pos]} edge (${list(s, nameOf)})`;
    errors.push({
      code: 'edge-invalid',
      message:
        s[0] === s[1]
          ? `${where2} repeats a colour. An edge always has 2 different colours.`
          : `${where2} has opposite colours together. No edge with ${list(s, nameOf)} exists.`,
      cubies: where,
    });
  }
}

function checkInput(f: string, length: number, perColour: number, names: ColorNames): CubeError[] {
  if (f.length !== length) {
    return [{ code: 'length', message: `Expected ${length} stickers but got ${f.length}.` }];
  }
  for (let i = 0; i < f.length; i++) {
    if (!isFaceLetter(f[i])) return [{ code: 'chars', message: `Sticker ${i + 1} is not painted.` }];
  }
  const errors: CubeError[] = [];
  for (const face of FACES) {
    const n = [...f].filter((c) => c === face).length;
    if (n !== perColour) {
      errors.push({
        code: 'counts',
        message: `${names[face]} has ${n} stickers but needs exactly ${perColour}.`,
      });
    }
  }
  return errors;
}

/**
 * Full check of a painted 3x3. Returns a specific, human-readable message for every problem
 * and the cubies to highlight. `state` is non-null only if the cube is completely valid.
 * `facelets` letters are model colours (U R F D L B); the UI maps real colours to letters.
 */
export function analyzeFacelets(f: string, names: ColorNames = DEFAULT_COLOR_NAMES): AnalysisResult {
  const errors = checkInput(f, 54, 9, names);
  if (errors.some((e) => e.code === 'length' || e.code === 'chars')) return { state: null, errors };
  const nameOf = (c: string) => names[c as Face] ?? c;
  const cs = CENTER_FACELETS.map((k) => f[k]);
  if (new Set(cs).size !== 6) {
    errors.push({ code: 'centers', message: 'Every centre must have a different colour.' });
  } else if (!LEGAL_CENTERS.has(cs.map((c) => FACES.indexOf(c as Face)).join(''))) {
    errors.push({ code: 'centers', message: 'The centre colours form a mirror image of a real cube.' });
  }
  const chars = [...f];
  checkCorners(chars, nameOf, errors);
  checkEdges(chars, nameOf, errors);
  if (errors.length) return { state: null, errors };
  const state = parseFaceletsUnchecked(f);
  errors.push(...validateState(state, 3));
  return { state: errors.length ? null : state, errors };
}

/** Strict 54-sticker -> state. Throws the first problem's message when the cube is invalid. */
export function fromFacelets(f: string, names: ColorNames = DEFAULT_COLOR_NAMES): CubeState {
  const r = analyzeFacelets(f, names);
  if (!r.state) throw new Error(r.errors[0].message);
  return r.state;
}

/* ---------------------------------- 2x2 ---------------------------------- */

/** 24-sticker string of a state (corners only). */
export function toFacelets24(state: CubeState): string {
  const f = toFacelets(state);
  return FACELET24_TO_54.map((i) => f[i]).join('');
}

export interface Analysis2x2 extends AnalysisResult {
  /** input colour letter -> model letter, so the DBL corner is the fixed one. */
  colorMap: Partial<Record<Face, Face>> | null;
}

/**
 * Full check of a painted 2x2 (24 stickers). A 2x2 has no centres, so the colours at the DBL
 * corner define which colour is which face (a rotation of the reference scheme). The returned
 * state always has DBL fixed, so only R U F moves are ever needed.
 */
export function analyzeFacelets2x2(f: string, names: ColorNames = DEFAULT_COLOR_NAMES): Analysis2x2 {
  const errors = checkInput(f, 24, 4, names);
  if (errors.some((e) => e.code === 'length' || e.code === 'chars')) {
    return { state: null, errors, colorMap: null };
  }
  const f54: string[] = new Array<string>(54).fill('?');
  FACELET24_TO_54.forEach((idx, i) => (f54[idx] = f[i]));

  // Relabel colours so that the DBL corner becomes the fixed D-B-L corner.
  const dbl = CORNER_FACELETS[6].map((k) => f54[k]) as [string, string, string];
  if (!identifyCorner(dbl)) {
    const probe: CubeError[] = [];
    const nm = (c: string) => names[c as Face] ?? c;
    checkCorners(
      f54.map((c, i) => (CORNER_FACELETS[6].includes(i) ? c : 'U')), // only the DBL corner is examined
      nm,
      probe,
    );
    const own = probe.filter((e) => e.cubies?.[0]?.position === 6);
    return { state: null, errors: [...errors, ...own], colorMap: null };
  }
  const map: Partial<Record<Face, Face>> = {};
  const [cD, cB, cL] = dbl as [Face, Face, Face];
  map[cD] = 'D';
  map[cB] = 'B';
  map[cL] = 'L';
  map[OPPOSITE[cD]] = 'U';
  map[OPPOSITE[cB]] = 'F';
  map[OPPOSITE[cL]] = 'R';
  const inverse: Partial<Record<Face, Face>> = {};
  for (const [k, v] of Object.entries(map) as [Face, Face][]) inverse[v] = k;
  const nameOf = (c: string) => names[(inverse[c as Face] ?? c) as Face] ?? c;

  const relabelled = f54.map((c) => (c === '?' ? '?' : (map[c as Face] ?? c)));
  checkCorners(relabelled, nameOf, errors);
  if (errors.length) return { state: null, errors, colorMap: map };

  // Only corner facelets are read below, so edge/centre placeholders do not matter.
  const cp: number[] = [];
  const co: number[] = [];
  for (let pos = 0; pos < 8; pos++) {
    const id = identifyCorner(CORNER_FACELETS[pos].map((k) => relabelled[k]) as [string, string, string]);
    cp.push(id!.piece);
    co.push(id!.twist);
  }
  const state: CubeState = { cp, co, ep: SOLVED_STATE.ep, eo: SOLVED_STATE.eo, centers: SOLVED_STATE.centers };
  errors.push(...validateState(state, 2));
  return { state: errors.length ? null : state, errors, colorMap: map };
}

/** Strict 24-sticker -> state. Throws the first problem's message when invalid. */
export function fromFacelets2x2(f: string, names: ColorNames = DEFAULT_COLOR_NAMES): CubeState {
  const r = analyzeFacelets2x2(f, names);
  if (!r.state) throw new Error(r.errors[0].message);
  return r.state;
}

/* ------------------------------ orientation ------------------------------ */

/**
 * Re-label colours so the centres are home (U centre = "U" colour ...). Slice moves and cube
 * rotations leave the centres elsewhere; solvers need them home. The physical cube is
 * unchanged, so a face-move solution for the result solves the real cube.
 */
export function normalizeOrientation(state: CubeState): CubeState {
  const relabel = new Map<string, string>();
  state.centers.forEach((piece, pos) => relabel.set(FACES[piece], FACES[pos]));
  const f = toFacelets(state)
    .split('')
    .map((c) => relabel.get(c)!)
    .join('');
  return parseFaceletsUnchecked(f);
}
