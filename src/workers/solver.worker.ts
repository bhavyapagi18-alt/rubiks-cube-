import type { CubeState, Move } from '../model/types';
import { solve2x2Optimal } from '../solvers/solver2x2';
import { solve2x2Beginner, type SolveStage } from '../solvers/solver2x2Beginner';
import { solve3x3Quick } from '../solvers/solver3x3';
import { solve3x3Beginner } from '../solvers/solver3x3Beginner';

export interface SolverWorkerRequest {
  id: number;
  size: 2 | 3;
  mode: 'quick' | 'learn';
  state: CubeState;
}

export interface SolverWorkerResponse {
  id: number;
  success: boolean;
  solution?: Move[];
  stages?: SolveStage[];
  error?: string;
  durationMs: number;
}

self.onmessage = (e: MessageEvent<SolverWorkerRequest>) => {
  const { id, size, mode, state } = e.data;
  const start = performance.now();

  try {
    let solution: Move[] = [];
    let stages: SolveStage[] | undefined;

    if (size === 2) {
      if (mode === 'quick') {
        solution = solve2x2Optimal(state);
      } else {
        const res = solve2x2Beginner(state);
        solution = res.solution;
        stages = res.stages;
      }
    } else {
      if (mode === 'quick') {
        solution = solve3x3Quick(state);
      } else {
        const res = solve3x3Beginner(state);
        solution = res.solution;
        stages = res.stages;
      }
    }

    const durationMs = performance.now() - start;
    const response: SolverWorkerResponse = {
      id,
      success: true,
      solution,
      stages,
      durationMs,
    };
    self.postMessage(response);
  } catch (err: unknown) {
    const durationMs = performance.now() - start;
    const response: SolverWorkerResponse = {
      id,
      success: false,
      error: err instanceof Error ? err.message : String(err),
      durationMs,
    };
    self.postMessage(response);
  }
};
