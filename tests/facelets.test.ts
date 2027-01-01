import { describe, expect, it } from 'vitest';
import {
  ALL_MOVES, FACES, analyzeFacelets, applyAlgorithm, fromFacelets, normalizeOrientation, randomScramble,
  randomState, scrambledState, seededRng, solvedState, statesEqual, toFacelets, isSolved, parseFaceletsUnchecked,
  type CubeState, type Move,
} from '../src/model';
import { SOLVED_FACELETS } from './helpers/geometry';

const rng = seededRng(777);
const randomSeq = (n: number): Move[] => Array.from({ length: n }, () => ALL_MOVES[Math.floor(rng() * ALL_MOVES.length)]);

describe('facelet conversion (3x3)', () => {
  it('round trip: random states', () => {
    for (let i = 0; i < 2000; i++) {
      const s = randomState(rng);
      const f = toFacelets(s);
      expect(f).toHaveLength(54);
      expect(statesEqual(fromFacelets(f), s)).toBe(true);
      expect(toFacelets(fromFacelets(f))).toBe(f);
    }
  });
  it('round trip: states with slice moves and rotations keep their orientation', () => {
    for (let i = 0; i < 1000; i++) {
      const s = applyAlgorithm(solvedState(), randomSeq(30));
      const r = analyzeFacelets(toFacelets(s));
      expect(r.errors).toEqual([]);
      expect(statesEqual(r.state!, s)).toBe(true);
    }
  });
  it('solved cube <-> canonical string', () => {
    expect(toFacelets(solvedState())).toBe(SOLVED_FACELETS);
    expect(statesEqual(fromFacelets(SOLVED_FACELETS), solvedState())).toBe(true);
  });
  it('each face of a facelet string has 9 stickers and every colour appears 9 times', () => {
    const f = toFacelets(randomState(rng));
    for (const c of FACES) expect([...f].filter((x) => x === c)).toHaveLength(9);
  });
});

describe('orientation normalisation', () => {
  it('moves centres home without changing the physical cube', () => {
    for (let i = 0; i < 500; i++) {
      const s = applyAlgorithm(solvedState(), randomSeq(25));
      const n = normalizeOrientation(s);
      expect(n.centers).toEqual([0, 1, 2, 3, 4, 5]);
      // facelet-wise the cubes are the same up to a pure colour relabelling
      const a = toFacelets(s);
      const b = toFacelets(n);
      const map = new Map<string, string>();
      for (let k = 0; k < 54; k++) {
        if (map.has(a[k])) expect(map.get(a[k])).toBe(b[k]);
        else map.set(a[k], b[k]);
      }
      expect(isSolved(s)).toBe(isSolved(n));
      expect(analyzeFacelets(toFacelets(n)).errors).toEqual([]);
    }
  });
  it('a pure face-move state is unchanged', () => {
    const s = scrambledState(randomScramble(30, 3, rng));
    expect(statesEqual(normalizeOrientation(s), s)).toBe(true);
  });
  it('parseFaceletsUnchecked rejects impossible stickers', () => {
    expect(() => parseFaceletsUnchecked('U'.repeat(54))).toThrow();
  });
});

export type { CubeState };
