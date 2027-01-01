import { describe, expect, it } from 'vitest';
import { solve3x3Quick } from '../src/solvers/solver3x3';
import { solve3x3Beginner } from '../src/solvers/solver3x3Beginner';
import { solvedState, applyAlgorithm, randomScramble, isSolved } from '../src/model';

describe('3x3 solvers', () => {
  it('quick solver returns empty array for solved state', () => {
    expect(solve3x3Quick(solvedState())).toEqual([]);
  });

  it('quick solver solves random scrambles within ~22 moves', () => {
    for (let i = 0; i < 3; i++) {
      const scramble = randomScramble(20);
      const state = applyAlgorithm(solvedState(), scramble);
      const solution = solve3x3Quick(state);
      expect(solution.length).toBeGreaterThan(0);
      expect(solution.length).toBeLessThanOrEqual(25);
      const after = applyAlgorithm(state, solution);
      expect(isSolved(after)).toBe(true);
    }
  }, 30_000);

  it('beginner solver produces staged solutions', () => {
    const scramble = randomScramble(15);
    const state = applyAlgorithm(solvedState(), scramble);
    const result = solve3x3Beginner(state);
    expect(result.stages.length).toBeGreaterThan(0);
    const after = applyAlgorithm(state, result.solution);
    expect(isSolved(after)).toBe(true);
  });
});
