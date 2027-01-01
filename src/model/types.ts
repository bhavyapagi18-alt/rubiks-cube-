import type { Face } from './constants';

export type { Face };

export const BASE_MOVES = ['U', 'D', 'L', 'R', 'F', 'B', 'M', 'E', 'S', 'x', 'y', 'z'] as const;
export type BaseMove = (typeof BASE_MOVES)[number];
/** Standard notation: U, U', U2 ... */
export type Move = `${BaseMove}${'' | "'" | '2'}`;

/** Quarter-turn amount: 1 = clockwise, 2 = half turn, 3 = counter-clockwise. */
export type Power = 1 | 2 | 3;

/**
 * Immutable cubie-level state.
 *
 *  cp[i]  : which corner piece sits at corner position i      (0-7)
 *  co[i]  : twist of the corner at position i                 (0-2)
 *  ep[i]  : which edge piece sits at edge position i          (0-11)
 *  eo[i]  : flip of the edge at position i                    (0-1)
 *  centers[i] : which centre piece sits at face position i (positions/pieces in U R F D L B order).
 *               Centres only move with slice moves (M E S) and whole-cube rotations (x y z).
 *               This array IS the whole-cube orientation: centers[0] tells which colour is on top.
 */
export interface CubeState {
  readonly cp: readonly number[];
  readonly co: readonly number[];
  readonly ep: readonly number[];
  readonly eo: readonly number[];
  readonly centers: readonly number[];
}

export type CubeSize = 2 | 3;

/** A validation problem with a human-readable message and the cubies to highlight. */
export interface CubeError {
  code: string;
  message: string;
  cubies?: readonly { type: 'corner' | 'edge'; position: number }[];
}

/** Random number generator returning [0,1). Injectable so tests can be seeded. */
export type Rng = () => number;
