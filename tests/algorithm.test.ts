import { describe, expect, it } from 'vitest';
import {
  applyAlgorithm, formatAlgorithm, invert, isIdentity, isSolved, parseAlgorithm, randomScramble,
  scrambledState, seededRng, solvedState, applyMove, FACE_MOVES, MOVES_2X2, ALL_MOVES, parseMove,
  type Move,
} from '../src/model';

const rng = seededRng(2024);

describe('algorithm notation', () => {
  it('parses and formats standard notation', () => {
    expect(parseAlgorithm("R U R' U2 (F2) M' x")).toEqual(['R', 'U', "R'", 'U2', 'F2', "M'", 'x']);
    expect(formatAlgorithm(parseAlgorithm("R  U\tR'"))).toBe("R U R'");
    expect(parseMove("R2'")).toBe('R2');
    expect(parseMove('R\u2019')).toBe("R'");
  });
  it('rejects garbage', () => {
    for (const bad of ['Q', 'R3', "R''", 'u', '2R', 'RR']) expect(() => parseAlgorithm(bad)).toThrow();
  });
  it('inverts strings and arrays', () => {
    expect(invert("R U R' U'")).toBe("U R U' R'");
    expect(invert('F2 B')).toBe("B' F2");
    expect(invert(parseAlgorithm('R U2'))).toEqual(['U2', "R'"]);
  });
});

describe('scramble + inverse returns to solved', () => {
  it('3x3 random-move scrambles (500 x 25 moves)', () => {
    for (let i = 0; i < 500; i++) {
      const sc = randomScramble(25, 3, rng);
      const s = applyAlgorithm(scrambledState(sc), invert(sc));
      expect(isIdentity(s)).toBe(true);
    }
  });
  it('2x2 scrambles only use R U F', () => {
    for (let i = 0; i < 200; i++) {
      const sc = randomScramble(15, 2, rng);
      expect(sc.every((m) => MOVES_2X2.includes(m))).toBe(true);
      expect(isIdentity(applyAlgorithm(scrambledState(sc), invert(sc)))).toBe(true);
    }
  });
  it('arbitrary sequences incl. slices and rotations (1000 x 40 moves)', () => {
    for (let i = 0; i < 1000; i++) {
      const seq: Move[] = Array.from({ length: 40 }, () => ALL_MOVES[Math.floor(rng() * ALL_MOVES.length)]);
      expect(isIdentity(applyAlgorithm(applyAlgorithm(solvedState(), seq), invert(seq)))).toBe(true);
    }
  });
  it('scrambles have no immediate face repeats', () => {
    for (let i = 0; i < 200; i++) {
      const sc = randomScramble(30, 3, rng);
      expect(sc.length).toBe(30);
      for (let k = 1; k < sc.length; k++) expect(sc[k][0]).not.toBe(sc[k - 1][0]);
      expect(sc.every((m) => FACE_MOVES.includes(m))).toBe(true);
    }
  });
  it('isSolved accepts whole-cube rotations but not scrambled cubes', () => {
    expect(isSolved(solvedState())).toBe(true);
    expect(isSolved(applyAlgorithm(solvedState(), 'x y z2'))).toBe(true);
    expect(isSolved(applyMove(solvedState(), 'R'))).toBe(false);
    expect(isSolved(applyMove(solvedState(), 'M'))).toBe(false);
  });
});
