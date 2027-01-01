import { describe, expect, it } from 'vitest';
import {
  ALL_MOVES, BASE_MOVES, applyAlgorithm, applyMove, isIdentity, randomState, seededRng, solvedState,
  statesEqual, toFacelets,
  type Move,
} from '../src/model';
import { SOLVED_FACELETS, geoApplyMove } from './helpers/geometry';

const rng = seededRng(12345);

describe('move tables', () => {
  it('solved cube serialises to the canonical facelet string', () => {
    expect(toFacelets(solvedState())).toBe(SOLVED_FACELETS);
  });

  it.each(BASE_MOVES)('%s applied 4 times returns identity', (m) => {
    let s = solvedState();
    for (let i = 0; i < 4; i++) s = applyMove(s, m);
    expect(isIdentity(s)).toBe(true);
    // and 4 times on a random state too
    let r = randomState(rng);
    const start = r;
    for (let i = 0; i < 4; i++) r = applyMove(r, m);
    expect(statesEqual(r, start)).toBe(true);
  });

  it.each(BASE_MOVES)('%s2 equals %s twice, and %s then %s\' cancels', (m) => {
    const a = applyMove(applyMove(solvedState(), m), m);
    expect(statesEqual(a, applyMove(solvedState(), `${m}2` as Move))).toBe(true);
    expect(isIdentity(applyMove(applyMove(solvedState(), m), `${m}'` as Move))).toBe(true);
  });

  it('every table (all 36 moves) matches an independent 3D-geometry model', () => {
    for (let k = 0; k < 20; k++) {
      // random start state: facelets from the cubie model, then compare each move both ways
      const s = k === 0 ? solvedState() : applyAlgorithm(solvedState(), 'R U2 F D\' L B M E S x y z'.split(' ').sort(() => rng() - 0.5).join(' '));
      for (const m of ALL_MOVES) {
        expect(toFacelets(applyMove(s, m)), `move ${m}`).toBe(geoApplyMove(toFacelets(s), m));
      }
    }
  });

  it('known identities hold', () => {
    const same = (a: string, b: string) =>
      expect(statesEqual(applyAlgorithm(solvedState(), a), applyAlgorithm(solvedState(), b))).toBe(true);
    same("R M' L'", 'x');
    same("U E' D'", 'y');
    same("F S B'", 'z');
    same('R U R\' U\' R U R\' U\' R U R\' U\' R U R\' U\' R U R\' U\' R U R\' U\'', '');
    // (R U) has order 105
    expect(isIdentity(applyAlgorithm(solvedState(), Array(105).fill('R U').join(' ')))).toBe(true);
    expect(isIdentity(applyAlgorithm(solvedState(), Array(104).fill('R U').join(' ')))).toBe(false);
    // the superflip-free "sune" has order 6
    expect(isIdentity(applyAlgorithm(solvedState(), Array(6).fill("R U R' U R U2 R'").join(' ')))).toBe(true);
  });

  it('slice moves move the centres; rotations re-orient the whole cube', () => {
    const m = applyMove(solvedState(), 'M');
    expect(m.centers).not.toEqual(solvedState().centers);
    const rotated = applyAlgorithm(solvedState(), 'x y');
    expect(rotated.centers).not.toEqual(solvedState().centers);
  });
});
