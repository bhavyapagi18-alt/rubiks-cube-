import { toFacelets } from './facelets';
import { MOVE_TABLES, SOLVED_STATE, compose } from './moves';
import { parseAlgorithm } from './algorithm';
import type { CubeState, Move } from './types';

export function solvedState(): CubeState {
  return SOLVED_STATE;
}

export function cloneState(s: CubeState): CubeState {
  return { cp: [...s.cp], co: [...s.co], ep: [...s.ep], eo: [...s.eo], centers: [...s.centers] };
}

export function statesEqual(a: CubeState, b: CubeState): boolean {
  const eq = (x: readonly number[], y: readonly number[]) => x.every((v, i) => v === y[i]);
  return eq(a.cp, b.cp) && eq(a.co, b.co) && eq(a.ep, b.ep) && eq(a.eo, b.eo) && eq(a.centers, b.centers);
}

/** Apply a single move (U, U', U2, M, x ...). Returns a new state. */
export function applyMove(state: CubeState, move: Move): CubeState {
  const t = MOVE_TABLES[move];
  if (!t) throw new Error(`Unknown move "${move}"`);
  return compose(state, t);
}

/** Apply "R U R' U'" (or an array of moves). Returns a new state. */
export function applyAlgorithm(state: CubeState, alg: string | readonly Move[]): CubeState {
  const moves = typeof alg === 'string' ? parseAlgorithm(alg) : alg;
  let s = state;
  for (const m of moves) s = applyMove(s, m);
  return s;
}

/** True only if every piece is home AND the cube has its original orientation. */
export function isIdentity(s: CubeState): boolean {
  return statesEqual(s, SOLVED_STATE);
}

/**
 * True if every face is a single colour. This also holds after whole-cube rotations (x y z)
 * and slice moves that happen to leave a solved-looking cube, which is what a person means by
 * "solved". Works for 2x2 states too (their edges and centres are always home).
 */
export function isSolved(s: CubeState): boolean {
  const f = toFacelets(s);
  for (let face = 0; face < 6; face++) {
    const c = f[face * 9];
    for (let i = 1; i < 9; i++) if (f[face * 9 + i] !== c) return false;
  }
  return true;
}
