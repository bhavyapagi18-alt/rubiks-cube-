import { toFacelets24 } from './validate';
import { MOVES_2X2, MOVE_TABLES, compose } from './moves';
import type { CubeState, Move, Rng } from './types';

/**
 * Checks if a 2x2 cube is solved.
 * A 2x2 is solved if each of its 6 faces has 4 identical sticker colours.
 * This holds even if the cube has been rotated.
 */
export function isSolved2x2(s: CubeState): boolean {
  const f = toFacelets24(s);
  for (let face = 0; face < 6; face++) {
    const start = face * 4;
    const c = f[start];
    for (let i = 1; i < 4; i++) {
      if (f[start + i] !== c) return false;
    }
  }
  return true;
}

/**
 * Generate a random 2x2 scramble using R, U, F moves (DBL fixed).
 * God's number for 2x2 is 11, so 11 moves is sufficient for any state.
 */
export function randomScramble2x2(length = 11, rng: Rng = Math.random): Move[] {
  const result: Move[] = [];
  let lastFace = '';

  while (result.length < length) {
    const candidate = MOVES_2X2[Math.floor(rng() * MOVES_2X2.length)];
    const face = candidate[0];
    if (face === lastFace) continue;
    result.push(candidate);
    lastFace = face;
  }

  return result;
}

interface RotationCandidate {
  moves: Move[];
  table: CubeState;
}

let rotationCandidatesCache: RotationCandidate[] | null = null;

function getRotationCandidates(): RotationCandidate[] {
  if (rotationCandidatesCache) return rotationCandidatesCache;

  const results: RotationCandidate[] = [];
  const seenCenters = new Set<string>();

  const queue: { moves: Move[]; table: CubeState }[] = [
    {
      moves: [],
      table: {
        cp: [0, 1, 2, 3, 4, 5, 6, 7],
        co: [0, 0, 0, 0, 0, 0, 0, 0],
        ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        centers: [0, 1, 2, 3, 4, 5],
      },
    },
  ];

  const rotMoves: Move[] = ['x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];

  while (queue.length > 0 && results.length < 24) {
    const curr = queue.shift()!;
    const key = curr.table.centers.join('');
    if (!seenCenters.has(key)) {
      seenCenters.add(key);
      results.push(curr);
    }

    if (curr.moves.length < 3) {
      for (const m of rotMoves) {
        const nextTable = compose(curr.table, MOVE_TABLES[m]);
        queue.push({
          moves: [...curr.moves, m],
          table: nextTable,
        });
      }
    }
  }

  rotationCandidatesCache = results;
  return results;
}

/**
 * Normalizes a 2x2 state by finding a whole-cube rotation that places
 * piece 6 (the reference DBL corner) into position 6 with twist 0.
 */
export function orient2x2ToDBL(state: CubeState): {
  normalized: CubeState;
  rotations: Move[];
} {
  const rotations = getRotationCandidates();

  for (const rot of rotations) {
    const rotated = compose(state, rot.table);
    if (rotated.cp[6] === 6 && rotated.co[6] === 0) {
      return {
        normalized: rotated,
        rotations: rot.moves,
      };
    }
  }

  return { normalized: state, rotations: [] };
}
