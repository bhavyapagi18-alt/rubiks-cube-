import { describe, expect, it } from 'vitest';
import { solve2x2Optimal } from '../src/solvers/solver2x2';
import { solvedState, applyAlgorithm, randomScramble2x2, isSolved2x2 } from '../src/model';

describe('2x2 optimal solver', () => {
  it('returns empty array for solved state', () => {
    expect(solve2x2Optimal(solvedState())).toEqual([]);
  });

  it('solves single moves', () => {
    for (const m of ['R', "U'", 'F2'] as const) {
      const s = applyAlgorithm(solvedState(), m);
      const sol = solve2x2Optimal(s);
      expect(sol.length).toBe(1);
      const after = applyAlgorithm(s, sol);
      expect(isSolved2x2(after)).toBe(true);
    }
  });

  it('solves 5 random 2x2 scrambles with optimal length <= 11', () => {
    for (let i = 0; i < 5; i++) {
      const scramble = randomScramble2x2(11);
      const s = applyAlgorithm(solvedState(), scramble);
      const sol = solve2x2Optimal(s);
      expect(sol.length).toBeLessThanOrEqual(11);
      const after = applyAlgorithm(s, sol);
      expect(isSolved2x2(after)).toBe(true);
    }
  });
});
