import {
  CENTER_FACELETS,
  CORNER_COLORS,
  CORNER_FACELETS,
  EDGE_COLORS,
  EDGE_FACELETS,
  FACES,
  type Face,
} from './constants';
import type { CubeState } from './types';

const FACE_SET = new Set<string>(FACES);

export function isFaceLetter(ch: string): ch is Face {
  return FACE_SET.has(ch);
}

/** Cubie state -> 54-char facelet string (letters are piece colours). */
export function toFacelets(state: CubeState): string {
  const f: string[] = new Array<string>(54).fill('?');
  for (let i = 0; i < 8; i++) {
    const piece = state.cp[i];
    const twist = state.co[i];
    for (let n = 0; n < 3; n++) {
      f[CORNER_FACELETS[i][(n + twist) % 3]] = CORNER_COLORS[piece][n];
    }
  }
  for (let i = 0; i < 12; i++) {
    const piece = state.ep[i];
    const flip = state.eo[i];
    for (let n = 0; n < 2; n++) {
      f[EDGE_FACELETS[i][(n + flip) % 2]] = EDGE_COLORS[piece][n];
    }
  }
  for (let i = 0; i < 6; i++) f[CENTER_FACELETS[i]] = FACES[state.centers[i]];
  return f.join('');
}

/** Identify the corner piece + twist from 3 clockwise sticker colours. null if impossible. */
export function identifyCorner(c: readonly [string, string, string]): { piece: number; twist: number } | null {
  for (let piece = 0; piece < 8; piece++) {
    for (let twist = 0; twist < 3; twist++) {
      // CORNER_COLORS[piece][n] must sit at sticker index (n + twist) % 3
      let ok = true;
      for (let n = 0; n < 3 && ok; n++) ok = c[(n + twist) % 3] === CORNER_COLORS[piece][n];
      if (ok) return { piece, twist };
    }
  }
  return null;
}

/** Identify the edge piece + flip from 2 sticker colours. null if impossible. */
export function identifyEdge(c: readonly [string, string]): { piece: number; flip: number } | null {
  for (let piece = 0; piece < 12; piece++) {
    if (c[0] === EDGE_COLORS[piece][0] && c[1] === EDGE_COLORS[piece][1]) return { piece, flip: 0 };
    if (c[0] === EDGE_COLORS[piece][1] && c[1] === EDGE_COLORS[piece][0]) return { piece, flip: 1 };
  }
  return null;
}

/**
 * Low-level parse used by the generator script and by `normalizeOrientation`.
 * Throws if any piece cannot be identified or a piece is duplicated. Does NOT check
 * twist/flip/parity (use validateState / analyzeFacelets for that).
 */
export function parseFaceletsUnchecked(f: string): CubeState {
  if (f.length !== 54) throw new Error(`Expected 54 facelets, got ${f.length}`);
  const cp: number[] = [];
  const co: number[] = [];
  const ep: number[] = [];
  const eo: number[] = [];
  for (let i = 0; i < 8; i++) {
    const s = CORNER_FACELETS[i].map((k) => f[k]) as [string, string, string];
    const r = identifyCorner(s);
    if (!r) throw new Error(`Corner ${i} has impossible colours ${s.join('')}`);
    cp.push(r.piece);
    co.push(r.twist);
  }
  for (let i = 0; i < 12; i++) {
    const s = EDGE_FACELETS[i].map((k) => f[k]) as [string, string];
    const r = identifyEdge(s);
    if (!r) throw new Error(`Edge ${i} has impossible colours ${s.join('')}`);
    ep.push(r.piece);
    eo.push(r.flip);
  }
  const centers = CENTER_FACELETS.map((k) => FACES.indexOf(f[k] as Face));
  if (new Set(cp).size !== 8 || new Set(ep).size !== 12 || new Set(centers).size !== 6) {
    throw new Error('Duplicate pieces');
  }
  return { cp, co, ep, eo, centers };
}
