import type { BaseMove, CubeState, Move, Power } from './types';

/**
 * MOVE TABLES (clockwise quarter turn of each base move).
 *
 * A table has the same shape as a CubeState: it is the state you get by applying the move to a
 * solved cube. Applying a table to state s gives
 *     cp'[i]      = s.cp[t.cp[i]]
 *     co'[i]      = (s.co[t.cp[i]] + t.co[i]) % 3
 *     ep'[i]      = s.ep[t.ep[i]]
 *     eo'[i]      = (s.eo[t.ep[i]] + t.eo[i]) % 2
 *     centers'[i] = s.centers[t.centers[i]]
 *
 * Face moves U D L R F B are the classic Kociemba tables. M (follows L), E (follows D),
 * S (follows F) and x (follows R), y (follows U), z (follows F) were generated from an
 * independent 3D model with `npm run gen:tables`. tests/moves.test.ts re-verifies EVERY table
 * (and its powers) against that 3D model, so these numbers are checked, not trusted.
 */
export const BASE_TABLES: Record<BaseMove, CubeState> = {
  U: {
    cp: [3, 0, 1, 2, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    centers: [0, 1, 2, 3, 4, 5],
  },
  R: {
    cp: [4, 1, 2, 0, 7, 5, 6, 3],
    co: [2, 0, 0, 1, 1, 0, 0, 2],
    ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    centers: [0, 1, 2, 3, 4, 5],
  },
  F: {
    cp: [1, 5, 2, 3, 0, 4, 6, 7],
    co: [1, 2, 0, 0, 2, 1, 0, 0],
    ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11],
    eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
    centers: [0, 1, 2, 3, 4, 5],
  },
  D: {
    cp: [0, 1, 2, 3, 5, 6, 7, 4],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    centers: [0, 1, 2, 3, 4, 5],
  },
  L: {
    cp: [0, 2, 6, 3, 4, 1, 5, 7],
    co: [0, 1, 2, 0, 0, 2, 1, 0],
    ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    centers: [0, 1, 2, 3, 4, 5],
  },
  B: {
    cp: [0, 1, 3, 7, 4, 5, 2, 6],
    co: [0, 0, 1, 2, 0, 0, 2, 1],
    ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
    eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
    centers: [0, 1, 2, 3, 4, 5],
  },
  M: {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 3, 2, 7, 4, 1, 6, 5, 8, 9, 10, 11],
    eo: [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0],
    centers: [5, 1, 0, 2, 4, 3],
  },
  E: {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 8],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
    centers: [0, 2, 4, 3, 5, 1],
  },
  S: {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [2, 1, 6, 3, 0, 5, 4, 7, 8, 9, 10, 11],
    eo: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0],
    centers: [4, 0, 2, 1, 3, 5],
  },
  x: {
    cp: [4, 5, 1, 0, 7, 6, 2, 3],
    co: [2, 1, 2, 1, 1, 2, 1, 2],
    ep: [8, 5, 9, 1, 11, 7, 10, 3, 4, 6, 2, 0],
    eo: [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0],
    centers: [2, 1, 3, 5, 4, 0],
  },
  y: {
    cp: [3, 0, 1, 2, 7, 4, 5, 6],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [3, 0, 1, 2, 7, 4, 5, 6, 11, 8, 9, 10],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
    centers: [0, 5, 1, 3, 2, 4],
  },
  z: {
    cp: [1, 5, 6, 2, 0, 4, 7, 3],
    co: [1, 2, 1, 2, 2, 1, 2, 1],
    ep: [2, 9, 6, 10, 0, 8, 4, 11, 1, 5, 7, 3],
    eo: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    centers: [4, 0, 2, 1, 3, 5],
  },
};

/** Apply table `t` to state `s` (pure). */
export function compose(s: CubeState, t: CubeState): CubeState {
  const cp = new Array<number>(8);
  const co = new Array<number>(8);
  const ep = new Array<number>(12);
  const eo = new Array<number>(12);
  const centers = new Array<number>(6);
  for (let i = 0; i < 8; i++) {
    cp[i] = s.cp[t.cp[i]];
    co[i] = (s.co[t.cp[i]] + t.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[i] = s.ep[t.ep[i]];
    eo[i] = (s.eo[t.ep[i]] + t.eo[i]) % 2;
  }
  for (let i = 0; i < 6; i++) centers[i] = s.centers[t.centers[i]];
  return { cp, co, ep, eo, centers };
}

const IDENTITY: CubeState = {
  cp: [0, 1, 2, 3, 4, 5, 6, 7],
  co: [0, 0, 0, 0, 0, 0, 0, 0],
  ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  centers: [0, 1, 2, 3, 4, 5],
};

const SUFFIX: Record<Power, '' | '2' | "'"> = { 1: '', 2: '2', 3: "'" };

/** Tables for every notation string: "U", "U2", "U'" ... built by repeating the base table. */
export const MOVE_TABLES: Record<Move, CubeState> = (() => {
  const out = {} as Record<Move, CubeState>;
  for (const base of Object.keys(BASE_TABLES) as BaseMove[]) {
    let t = IDENTITY;
    for (const p of [1, 2, 3] as const) {
      t = compose(t, BASE_TABLES[base]);
      out[`${base}${SUFFIX[p]}` as Move] = t;
    }
  }
  return out;
})();

export const ALL_MOVES = Object.keys(MOVE_TABLES) as Move[];
/** The 18 face moves (the half-turn metric set). */
export const FACE_MOVES: readonly Move[] = (['U', 'D', 'L', 'R', 'F', 'B'] as const).flatMap(
  (b) => [b, `${b}2`, `${b}'`] as Move[],
);
/** The 9 moves a 2x2 needs (fixed DBL corner). */
export const MOVES_2X2: readonly Move[] = ['R', 'R2', "R'", 'U', 'U2', "U'", 'F', 'F2', "F'"];

export const SOLVED_STATE: CubeState = IDENTITY;
