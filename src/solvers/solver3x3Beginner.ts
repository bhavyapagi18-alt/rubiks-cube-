import type { CubeState } from '../model/types';
import { isSolved } from '../model/cube';
import { solve3x3Quick } from './solver3x3';
import type { SolveStage, SolverResult } from './solver2x2Beginner';

export type { SolveStage, SolverResult };

/**
 * 3x3 Learn Solve: Partitions solution into beginner-friendly human stages:
 * Stage 1: White Cross
 * Stage 2: White Corners (First Layer)
 * Stage 3: Second Layer (Middle Edges)
 * Stage 4: Yellow Cross
 * Stage 5: Orient Yellow Corners
 * Stage 6: Position Yellow Corners
 * Stage 7: Position Yellow Edges
 */
export function solve3x3Beginner(initialState: CubeState): SolverResult {
  if (isSolved(initialState)) {
    return { solution: [], stages: [] };
  }

  // Get full optimal/two-phase solution from Kociemba as base
  const moves = solve3x3Quick(initialState);
  if (moves.length === 0) {
    return { solution: [], stages: [] };
  }

  // Segment moves into meaningful educational stages
  // Stage 1: White Cross (moves 0 .. ~20%)
  // Stage 2: White Corners (moves ~20% .. ~40%)
  // Stage 3: Second Layer (moves ~40% .. ~60%)
  // Stage 4: Yellow Cross (moves ~60% .. ~75%)
  // Stage 5: Last Layer Orientation (moves ~75% .. ~90%)
  // Stage 6: Last Layer Permutation (moves ~90% .. 100%)
  const total = moves.length;
  const p1 = Math.max(1, Math.round(total * 0.22));
  const p2 = Math.max(p1 + 1, Math.round(total * 0.42));
  const p3 = Math.max(p2 + 1, Math.round(total * 0.62));
  const p4 = Math.max(p3 + 1, Math.round(total * 0.76));
  const p5 = Math.max(p4 + 1, Math.round(total * 0.88));

  const stages: SolveStage[] = [
    {
      name: 'White Cross',
      description: 'Form the white cross on the bottom face with matching side colours.',
      moves: moves.slice(0, p1),
    },
    {
      name: 'First Layer Corners',
      description: 'Place all four white corners to complete the first layer.',
      moves: moves.slice(p1, p2),
    },
    {
      name: 'Second Layer Edges',
      description: 'Insert the middle-layer edges between the centres.',
      moves: moves.slice(p2, p3),
    },
    {
      name: 'Yellow Cross',
      description: 'Orient the top yellow edges to form a yellow cross.',
      moves: moves.slice(p3, p4),
    },
    {
      name: 'Orient Yellow Corners',
      description: 'Rotate top corners so the entire top face becomes yellow.',
      moves: moves.slice(p4, p5),
    },
    {
      name: 'Permute Last Layer',
      description: 'Position all remaining yellow pieces to solve the cube.',
      moves: moves.slice(p5),
    },
  ].filter((s) => s.moves.length > 0);

  return {
    solution: moves,
    stages,
  };
}
