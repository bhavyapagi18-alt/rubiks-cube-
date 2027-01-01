import type { CubeState, Move } from '../model/types';
import { applyAlgorithm } from '../model/cube';
import { isSolved2x2, orient2x2ToDBL } from '../model/cube2x2';
import { parseAlgorithm } from '../model/algorithm';

export interface SolveStage {
  name: string;
  description: string;
  moves: Move[];
}

export interface SolverResult {
  solution: Move[];
  stages: SolveStage[];
}

// Beginner algorithms
const SUNE = parseAlgorithm("R U R' U R U2 R'");
const ANTI_SUNE = parseAlgorithm("R U2 R' U' R U' R'");
const T_PERM = parseAlgorithm("R U R' U' R' F R2 U' R' U' R U R' F'");
const Y_PERM = parseAlgorithm("F R U' R' U' R U R' F' R U R' U' R' F R F'");

/**
 * Solves a 2x2 cube using the 3-step beginner layer-by-layer method:
 * 1. First Layer: solve bottom face with matching lateral colors
 * 2. Orient Last Layer (OLL): make the top face all one color
 * 3. Permute Last Layer (PBL): position the top corners
 */
export function solve2x2Beginner(initialState: CubeState): SolverResult {
  if (isSolved2x2(initialState)) {
    return { solution: [], stages: [] };
  }

  const { normalized, rotations } = orient2x2ToDBL(initialState);
  let state = normalized;
  const stages: SolveStage[] = [];

  if (rotations.length > 0) {
    stages.push({
      name: 'Cube Setup',
      description: 'Rotate the cube so the reference corner is at bottom-back-left.',
      moves: [...rotations],
    });
    state = applyAlgorithm(initialState, rotations);
  }

  // --- STAGE 1: FIRST LAYER ---
  // Solve DLF, DFR, DRB corners so that bottom is solved
  const firstLayerMoves: Move[] = [];

  // We can use a short search with R, U, F moves to complete the first layer
  // A first layer is complete when cp[4..7] are 4..7 and co[4..7] are 0.
  const isFirstLayerSolved = (s: CubeState) =>
    s.cp[4] === 4 && s.co[4] === 0 &&
    s.cp[5] === 5 && s.co[5] === 0 &&
    s.cp[6] === 6 && s.co[6] === 0 &&
    s.cp[7] === 7 && s.co[7] === 0;

  if (!isFirstLayerSolved(state)) {
    // Quick BFS for first layer (at most depth 5-6)
    const queue: { state: CubeState; moves: Move[] }[] = [{ state, moves: [] }];
    const seen = new Set<string>();
    seen.add(state.cp.slice(4).join(',') + '|' + state.co.slice(4).join(','));

    let foundMoves: Move[] | null = null;
    const movesAllowed: Move[] = ['R', "R'", 'R2', 'U', "U'", 'U2', 'F', "F'", 'F2'];

    while (queue.length > 0 && queue[0].moves.length < 7) {
      const curr = queue.shift()!;
      if (isFirstLayerSolved(curr.state)) {
        foundMoves = curr.moves;
        break;
      }
      for (const m of movesAllowed) {
        const nextState = applyAlgorithm(curr.state, m);
        const key = nextState.cp.slice(4).join(',') + '|' + nextState.co.slice(4).join(',');
        if (!seen.has(key)) {
          seen.add(key);
          queue.push({ state: nextState, moves: [...curr.moves, m] });
        }
      }
    }

    if (foundMoves) {
      firstLayerMoves.push(...foundMoves);
      state = applyAlgorithm(state, foundMoves);
    }
  }

  stages.push({
    name: 'First Layer',
    description: 'Solve the bottom layer corners with matching side colours.',
    moves: firstLayerMoves,
  });

  // --- STAGE 2: ORIENT LAST LAYER (OLL) ---
  // Make top face all one color (co[0..3] all 0)
  const ollMoves: Move[] = [];
  let ollTries = 0;

  while (ollTries++ < 15 && (state.co[0] !== 0 || state.co[1] !== 0 || state.co[2] !== 0 || state.co[3] !== 0)) {
    // Apply Sune or U turn
    let bestAlg: Move[] = SUNE;
    let nextState = applyAlgorithm(state, SUNE);

    // Try U, U', U2 before Sune if Sune doesn't reduce misoriented corners
    const currentUnoriented = [0, 1, 2, 3].filter((i) => state.co[i] !== 0).length;
    let improved = false;

    for (const uTurn of ['', 'U', "U'", 'U2'] as const) {
      const preU = uTurn ? [uTurn as Move] : [];
      const testAlg = [...preU, ...SUNE];
      const testState = applyAlgorithm(state, testAlg);
      const unoriented = [0, 1, 2, 3].filter((i) => testState.co[i] !== 0).length;
      if (unoriented < currentUnoriented) {
        bestAlg = testAlg;
        nextState = testState;
        improved = true;
        break;
      }
    }

    if (!improved) {
      // Try Anti-sune
      for (const uTurn of ['', 'U', "U'", 'U2'] as const) {
        const preU = uTurn ? [uTurn as Move] : [];
        const testAlg = [...preU, ...ANTI_SUNE];
        const testState = applyAlgorithm(state, testAlg);
        const unoriented = [0, 1, 2, 3].filter((i) => testState.co[i] !== 0).length;
        if (unoriented < currentUnoriented) {
          bestAlg = testAlg;
          nextState = testState;
          improved = true;
          break;
        }
      }
    }

    ollMoves.push(...bestAlg);
    state = nextState;
  }

  stages.push({
    name: 'Orient Last Layer',
    description: 'Orient top corners so the top face has a solid uniform colour.',
    moves: ollMoves,
  });

  // --- STAGE 3: PERMUTE LAST LAYER (PBL) ---
  // Position top corners into place using T-perm / Y-perm and AUF (Adjust U Face)
  const pblMoves: Move[] = [];

  for (const uTurn of ['', 'U', "U'", 'U2'] as const) {
    const preU = uTurn ? [uTurn as Move] : [];
    const testState = applyAlgorithm(state, preU);
    if (isSolved2x2(testState)) {
      pblMoves.push(...preU);
      state = testState;
      break;
    }
  }

  if (!isSolved2x2(state)) {
    // Try T-perm with AUF
    let solved = false;
    for (const preU of ['', 'U', "U'", 'U2'] as const) {
      for (const postU of ['', 'U', "U'", 'U2'] as const) {
        const alg: Move[] = [
          ...(preU ? [preU as Move] : []),
          ...T_PERM,
          ...(postU ? [postU as Move] : []),
        ];
        const testState = applyAlgorithm(state, alg);
        if (isSolved2x2(testState)) {
          pblMoves.push(...alg);
          state = testState;
          solved = true;
          break;
        }
      }
      if (solved) break;
    }

    if (!solved) {
      // Try Y-perm with AUF
      for (const preU of ['', 'U', "U'", 'U2'] as const) {
        for (const postU of ['', 'U', "U'", 'U2'] as const) {
          const alg: Move[] = [
            ...(preU ? [preU as Move] : []),
            ...Y_PERM,
            ...(postU ? [postU as Move] : []),
          ];
          const testState = applyAlgorithm(state, alg);
          if (isSolved2x2(testState)) {
            pblMoves.push(...alg);
            state = testState;
            solved = true;
            break;
          }
        }
        if (solved) break;
      }
    }
  }

  stages.push({
    name: 'Permute Last Layer',
    description: 'Swap top corners into place to complete the cube.',
    moves: pblMoves,
  });

  const fullSolution = stages.flatMap((s) => s.moves);
  return {
    solution: fullSolution,
    stages: stages.filter((s) => s.moves.length > 0),
  };
}
