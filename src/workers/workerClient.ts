import type { CubeState, Move } from '../model/types';
import type { SolveStage } from '../solvers/solver2x2Beginner';
import type { SolverWorkerRequest, SolverWorkerResponse } from './solver.worker';
import { solve2x2Optimal } from '../solvers/solver2x2';
import { solve2x2Beginner } from '../solvers/solver2x2Beginner';
import { solve3x3Quick } from '../solvers/solver3x3';
import { solve3x3Beginner } from '../solvers/solver3x3Beginner';

export interface SolveOptions {
  size: 2 | 3;
  mode: 'quick' | 'learn';
  state: CubeState;
  timeoutMs?: number;
}

export interface SolveResult {
  solution: Move[];
  stages?: SolveStage[];
  durationMs: number;
}

let workerInstance: Worker | null = null;
let requestIdCounter = 0;
const pendingRequests = new Map<
  number,
  {
    resolve: (res: SolveResult) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }
>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null; // Node/test fallback
  }

  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./solver.worker.ts', import.meta.url), {
        type: 'module',
      });
      workerInstance.onmessage = (e: MessageEvent<SolverWorkerResponse>) => {
        const { id, success, solution, stages, error, durationMs } = e.data;
        const entry = pendingRequests.get(id);
        if (!entry) return;
        pendingRequests.delete(id);
        clearTimeout(entry.timer);

        if (success) {
          entry.resolve({ solution: solution ?? [], stages, durationMs });
        } else {
          entry.reject(new Error(error ?? 'Solver failed'));
        }
      };
      workerInstance.onerror = (err) => {
        console.error('Solver worker error:', err);
      };
    } catch {
      workerInstance = null;
    }
  }

  return workerInstance;
}

/**
 * Executes a solver asynchronously without blocking the UI thread.
 */
export async function solveAsync(options: SolveOptions): Promise<SolveResult> {
  const { size, mode, state, timeoutMs = 15000 } = options;
  const worker = getWorker();

  if (!worker) {
    // Direct execution fallback for environments without Web Workers
    const start = performance.now();
    let solution: Move[] = [];
    let stages: SolveStage[] | undefined;

    if (size === 2) {
      if (mode === 'quick') solution = solve2x2Optimal(state);
      else {
        const r = solve2x2Beginner(state);
        solution = r.solution;
        stages = r.stages;
      }
    } else {
      if (mode === 'quick') solution = solve3x3Quick(state);
      else {
        const r = solve3x3Beginner(state);
        solution = r.solution;
        stages = r.stages;
      }
    }

    return {
      solution,
      stages,
      durationMs: performance.now() - start,
    };
  }

  return new Promise<SolveResult>((resolve, reject) => {
    const id = ++requestIdCounter;
    const timer = setTimeout(() => {
      pendingRequests.delete(id);
      reject(new Error(`Solver timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    pendingRequests.set(id, { resolve, reject, timer });

    const request: SolverWorkerRequest = {
      id,
      size,
      mode,
      state,
    };

    worker.postMessage(request);
  });
}
