import Cube from './kociemba.js';
import { normalizeOrientation, toFacelets, parseAlgorithm, isSolved } from '../model';
import type { CubeState, Move } from '../model';

let solverInitialized = false;

export function init3x3Solver(): void {
  if (!solverInitialized) {
    Cube.initSolver();
    solverInitialized = true;
  }
}

/**
 * Solves a 3x3 cube state using the Kociemba two-phase algorithm (~20 moves).
 * Handles whole-cube rotations and slice-move centre displacements automatically.
 */
export function solve3x3Quick(state: CubeState): Move[] {
  if (isSolved(state)) return [];

  init3x3Solver();

  // Normalize orientation so centers are home (solvers assume standard centers)
  const normState = normalizeOrientation(state);
  const facelets = toFacelets(normState);

  const cube = Cube.fromString(facelets);
  const algStr = cube.solve();
  const moves = parseAlgorithm(algStr);

  return moves;
}
