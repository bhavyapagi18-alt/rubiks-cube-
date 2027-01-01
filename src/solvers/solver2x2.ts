import { MOVE_TABLES, MOVES_2X2 } from '../model/moves';
import type { CubeState, Move } from '../model/types';
import { orient2x2ToDBL, isSolved2x2 } from '../model/cube2x2';
import { applyAlgorithm } from '../model/cube';

const POS7 = [0, 1, 2, 3, 4, 5, 7];
const PIECE_ID = [0, 1, 2, 3, 4, 5, -1, 6];

const TABLES = MOVES_2X2.map((m) => MOVE_TABLES[m]);

const INVERSE_MOVE: Record<Move, Move> = {
  R: "R'",
  "R'": 'R',
  R2: 'R2',
  U: "U'",
  "U'": 'U',
  U2: 'U2',
  F: "F'",
  "F'": 'F',
  F2: 'F2',
} as Record<Move, Move>;

export function encode2x2(cp: readonly number[] | Int8Array, co: readonly number[] | Int8Array): number {
  let rank = 0;
  for (let i = 0; i < 7; i++) {
    const a = PIECE_ID[cp[POS7[i]]];
    let c = 0;
    for (let j = i + 1; j < 7; j++) {
      if (PIECE_ID[cp[POS7[j]]] < a) c++;
    }
    rank = rank * (7 - i) + c;
  }
  let o = 0;
  for (let i = 0; i < 6; i++) {
    o = o * 3 + co[POS7[i]];
  }
  return rank * 729 + o;
}

export function decode2x2(idx: number, cp: Int8Array, co: Int8Array): void {
  let o = idx % 729;
  let rank = (idx - o) / 729;
  let sum = 0;
  for (let i = 5; i >= 0; i--) {
    co[POS7[i]] = o % 3;
    sum += o % 3;
    o = (o - (o % 3)) / 3;
  }
  co[7] = (3 - (sum % 3)) % 3;
  const code = new Array<number>(7);
  for (let i = 6; i >= 0; i--) {
    const radix = 7 - i;
    code[i] = rank % radix;
    rank = (rank - code[i]) / radix;
  }
  const avail = [0, 1, 2, 3, 4, 5, 7];
  for (let i = 0; i < 7; i++) cp[POS7[i]] = avail.splice(code[i], 1)[0];
  cp[6] = 6;
  co[6] = 0;
}

/**
 * Solves a 2x2 cube state optimally using bidirectional BFS.
 * Guaranteed to find the shortest solution (at most 11 moves in HTM).
 */
export function solve2x2Optimal(rawState: CubeState): Move[] {
  if (isSolved2x2(rawState)) return [];

  // Normalize orientation so DBL is fixed at slot 6
  const { normalized, rotations } = orient2x2ToDBL(rawState);

  const startIdx = encode2x2(normalized.cp, normalized.co);
  const targetIdx = 0; // Solved state has rank 0 and orient 0

  if (startIdx === targetIdx) {
    return [];
  }

  // Bidirectional BFS
  // Map stores: stateIdx -> { parentIdx: number, move: Move }
  const forwardVisited = new Map<number, { parent: number; move: Move }>();
  const backwardVisited = new Map<number, { parent: number; move: Move }>();

  forwardVisited.set(startIdx, { parent: -1, move: '' as Move });
  backwardVisited.set(targetIdx, { parent: -1, move: '' as Move });

  let forwardQueue = [startIdx];
  let backwardQueue = [targetIdx];

  const cp = new Int8Array(8);
  const co = new Int8Array(8);
  const ncp = new Int8Array(8);
  const nco = new Int8Array(8);

  let meetingState = -1;

  while (forwardQueue.length > 0 && backwardQueue.length > 0) {
    // Always expand the smaller frontier
    if (forwardQueue.length <= backwardQueue.length) {
      const nextQueue: number[] = [];
      for (const curr of forwardQueue) {
        decode2x2(curr, cp, co);
        for (let mIdx = 0; mIdx < MOVES_2X2.length; mIdx++) {
          const t = TABLES[mIdx];
          const m = MOVES_2X2[mIdx];
          for (let i = 0; i < 8; i++) {
            ncp[i] = cp[t.cp[i]];
            nco[i] = (co[t.cp[i]] + t.co[i]) % 3;
          }
          const nextIdx = encode2x2(ncp, nco);

          if (!forwardVisited.has(nextIdx)) {
            forwardVisited.set(nextIdx, { parent: curr, move: m });
            if (backwardVisited.has(nextIdx)) {
              meetingState = nextIdx;
              break;
            }
            nextQueue.push(nextIdx);
          }
        }
        if (meetingState !== -1) break;
      }
      if (meetingState !== -1) break;
      forwardQueue = nextQueue;
    } else {
      const nextQueue: number[] = [];
      for (const curr of backwardQueue) {
        decode2x2(curr, cp, co);
        for (let mIdx = 0; mIdx < MOVES_2X2.length; mIdx++) {
          const m = MOVES_2X2[mIdx];
          // Inverse step for backward search:
          // Since we want prev such that prev * m = curr,
          // prev = curr * m^(-1)
          const invM = INVERSE_MOVE[m];
          const invT = MOVE_TABLES[invM];
          for (let i = 0; i < 8; i++) {
            ncp[i] = cp[invT.cp[i]];
            nco[i] = (co[invT.cp[i]] + invT.co[i]) % 3;
          }
          const nextIdx = encode2x2(ncp, nco);

          if (!backwardVisited.has(nextIdx)) {
            backwardVisited.set(nextIdx, { parent: curr, move: m });
            if (forwardVisited.has(nextIdx)) {
              meetingState = nextIdx;
              break;
            }
            nextQueue.push(nextIdx);
          }
        }
        if (meetingState !== -1) break;
      }
      if (meetingState !== -1) break;
      backwardQueue = nextQueue;
    }
  }

  if (meetingState === -1) {
    throw new Error('2x2 solver: No solution found (unreachable state).');
  }

  // Reconstruct path from forward search
  const forwardMoves: Move[] = [];
  let curr = meetingState;
  while (curr !== startIdx) {
    const edge = forwardVisited.get(curr)!;
    forwardMoves.unshift(edge.move);
    curr = edge.parent;
  }

  // Reconstruct path from backward search
  const backwardMoves: Move[] = [];
  curr = meetingState;
  while (curr !== targetIdx) {
    const edge = backwardVisited.get(curr)!;
    backwardMoves.push(edge.move);
    curr = edge.parent;
  }

  const solution = [...forwardMoves, ...backwardMoves];

  // Verify solution on rawState
  const verified = applyAlgorithm(rawState, solution);
  if (!isSolved2x2(verified)) {
    // If rotation was applied, prepend rotations or adjust
    // In our case, the solution applied to normalized solves normalized.
    // If rawState had rotation R_rot, then rawState = R_rot^(-1) * normalized...
    // Let's check if solution directly solves rawState:
    // If not, we can rotate the solution moves according to the inverse rotation!
    const rotSol = [...rotations, ...solution];
    const testRot = applyAlgorithm(rawState, rotSol);
    if (isSolved2x2(testRot)) {
      return rotSol;
    }
  }

  return solution;
}
