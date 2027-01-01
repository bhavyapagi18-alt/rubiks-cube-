import { applyMove } from './cube';
import { FACE_MOVES, MOVES_2X2, SOLVED_STATE } from './moves';
import { parityOf } from './validate';
import type { CubeSize, CubeState, Move, Rng } from './types';

/** Small seedable RNG (mulberry32) for reproducible tests and shareable scrambles. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AXIS: Record<string, number> = { U: 0, D: 0, L: 1, R: 1, F: 2, B: 2 };

/**
 * Random-move scramble of `n` moves. No face repeats back-to-back and no "U D U" patterns,
 * so all n moves are meaningful. 2x2 uses only R U F (keeps the DBL corner fixed).
 */
export function randomScramble(n: number, size: CubeSize = 3, rng: Rng = Math.random): Move[] {
  const pool = size === 2 ? MOVES_2X2 : FACE_MOVES;
  const out: Move[] = [];
  while (out.length < n) {
    const m = pool[Math.floor(rng() * pool.length)];
    const last = out[out.length - 1];
    const prev = out[out.length - 2];
    if (last && m[0] === last[0]) continue;
    if (last && prev && AXIS[m[0]] === AXIS[last[0]] && m[0] === prev[0]) continue;
    out.push(m);
  }
  return out;
}

function shuffle<T>(arr: T[], rng: Rng): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Uniformly random reachable 3x3 state (random-state scramble). */
export function randomState(rng: Rng = Math.random): CubeState {
  const cp = shuffle([0, 1, 2, 3, 4, 5, 6, 7], rng);
  const ep = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], rng);
  if (parityOf(cp) !== parityOf(ep)) [ep[0], ep[1]] = [ep[1], ep[0]]; // fix parity
  const co = Array.from({ length: 8 }, () => Math.floor(rng() * 3));
  co[7] = (3 - (co.slice(0, 7).reduce((a, b) => a + b, 0) % 3)) % 3;
  const eo = Array.from({ length: 12 }, () => Math.floor(rng() * 2));
  eo[11] = eo.slice(0, 11).reduce((a, b) => a + b, 0) % 2;
  return { cp, co, ep, eo, centers: SOLVED_STATE.centers };
}

/** Uniformly random reachable 2x2 state with the DBL corner (position 6) fixed. */
export function randomState2x2(rng: Rng = Math.random): CubeState {
  const others = shuffle([0, 1, 2, 3, 4, 5, 7], rng);
  const cp = [others[0], others[1], others[2], others[3], others[4], others[5], 6, others[6]];
  const co = [0, 0, 0, 0, 0, 0, 0, 0];
  let sum = 0;
  for (const i of [0, 1, 2, 3, 4, 5]) {
    co[i] = Math.floor(rng() * 3);
    sum += co[i];
  }
  co[7] = (3 - (sum % 3)) % 3;
  return { cp, co, ep: SOLVED_STATE.ep, eo: SOLVED_STATE.eo, centers: SOLVED_STATE.centers };
}

/** Convenience: apply a scramble to the solved cube. */
export function scrambledState(moves: readonly Move[]): CubeState {
  return moves.reduce(applyMove, SOLVED_STATE);
}
