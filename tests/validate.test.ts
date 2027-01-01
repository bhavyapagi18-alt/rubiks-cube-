import { describe, expect, it } from 'vitest';
import {
  analyzeFacelets, analyzeFacelets2x2, applyAlgorithm, fromFacelets2x2, randomState, randomState2x2,
  seededRng, solvedState, statesEqual, toFacelets, toFacelets24, validateState, CORNER_FACELETS, DEFAULT_COLOR_NAMES,
  type CubeState, type Move, ALL_MOVES,
} from '../src/model';

const rng = seededRng(99);
const codes = (f: string) => analyzeFacelets(f).errors.map((e) => e.code);
const set = (f: string, i: number, c: string) => f.slice(0, i) + c + f.slice(i + 1);
const mut = (s: CubeState, patch: Partial<Record<keyof CubeState, number[]>>): CubeState => ({ ...s, ...patch });

describe('3x3 validation', () => {
  it('accepts every valid state', () => {
    for (let i = 0; i < 3000; i++) {
      const r = analyzeFacelets(toFacelets(randomState(rng)));
      expect(r.errors).toEqual([]);
      expect(r.state).not.toBeNull();
    }
    for (const m of ALL_MOVES) expect(analyzeFacelets(toFacelets(applyAlgorithm(solvedState(), m))).errors).toEqual([]);
  });

  it('rejects a single twisted corner with a specific message and highlights candidates', () => {
    for (let c = 0; c < 8; c++) for (const t of [1, 2]) {
      const s = randomState(rng);
      const co = [...s.co];
      co[c] = (co[c] + t) % 3;
      const r = analyzeFacelets(toFacelets(mut(s, { co })));
      expect(r.state).toBeNull();
      expect(r.errors.map((e) => e.code)).toEqual(['corner-twist']);
      expect(r.errors[0].message).toContain('One corner is twisted');
      // highlighted cubies = exactly the corners that currently have a non-zero twist
      const twisted = r.errors[0].cubies!.map((q) => q.position);
      expect(twisted).toEqual(co.flatMap((t, i) => (t ? [i] : [])));
      // on an otherwise solved cube the highlight is exactly the offending corner
      const solvedCo = [0, 0, 0, 0, 0, 0, 0, 0];
      solvedCo[c] = t;
      const only = analyzeFacelets(toFacelets(mut(solvedState(), { co: solvedCo })));
      expect(only.errors[0].cubies).toEqual([{ type: 'corner', position: c }]);
    }
  });

  it('rejects a single flipped edge', () => {
    for (let e = 0; e < 12; e++) {
      const s = randomState(rng);
      const eo = [...s.eo];
      eo[e] ^= 1;
      const r = analyzeFacelets(toFacelets(mut(s, { eo })));
      expect(r.errors.map((x) => x.code)).toEqual(['edge-flip']);
      expect(r.errors[0].message).toContain('One edge is flipped');
      expect(r.errors[0].cubies!.map((q) => q.position)).toEqual(eo.flatMap((f, i) => (f ? [i] : [])));
      const solvedEo = new Array<number>(12).fill(0);
      solvedEo[e] = 1;
      const only = analyzeFacelets(toFacelets(mut(solvedState(), { eo: solvedEo })));
      expect(only.errors[0].cubies).toEqual([{ type: 'edge', position: e }]);
    }
  });

  it('rejects two swapped edges and two swapped corners (parity)', () => {
    for (let i = 0; i < 50; i++) {
      const s = randomState(rng);
      const ep = [...s.ep];
      [ep[2], ep[9]] = [ep[9], ep[2]];
      const eo = [...s.eo];
      [eo[2], eo[9]] = [eo[9], eo[2]];
      expect(codes(toFacelets(mut(s, { ep, eo })))).toEqual(['parity']);
      const cp = [...s.cp];
      [cp[0], cp[5]] = [cp[5], cp[0]];
      const co = [...s.co];
      [co[0], co[5]] = [co[5], co[0]];
      const r = analyzeFacelets(toFacelets(mut(s, { cp, co })));
      expect(r.errors.map((e) => e.code)).toEqual(['parity']);
      expect(r.errors[0].message).toContain('swapped');
    }
  });

  it('rejects impossible corners: repeated colour, opposite colours, mirrored order', () => {
    const f = toFacelets(solvedState());
    const [a, b, c] = CORNER_FACELETS[0]; // URF corner: U R F
    expect(codes(set(f, b, 'U'))).toContain('corner-invalid');
    const opp = analyzeFacelets(set(f, b, 'D')); // URF corner becomes U + D + F
    expect(opp.errors.some((e) => e.code === 'corner-invalid' && /opposite|repeats/.test(e.message))).toBe(true);
    // mirrored: swap the R and F stickers of the URF corner
    const mirrored = set(set(f, b, f[c]), c, f[b]);
    const r = analyzeFacelets(mirrored);
    expect(r.errors.some((e) => e.code === 'corner-invalid' && e.message.includes('mirrored'))).toBe(true);
    expect(r.errors.find((e) => e.code === 'corner-invalid')!.cubies).toEqual([{ type: 'corner', position: 0 }]);
    void a;
  });

  it('names the exact missing combination for opposite colours', () => {
    // Orange (L) next to Red (R) on one corner: make URF corner W-R-O
    const f = toFacelets(solvedState());
    const bad = set(f, CORNER_FACELETS[0][2], 'L'); // F sticker -> Orange
    const e = analyzeFacelets(bad).errors.find((x) => x.code === 'corner-invalid')!;
    expect(e.message).toContain(`${DEFAULT_COLOR_NAMES.U} + ${DEFAULT_COLOR_NAMES.R} + ${DEFAULT_COLOR_NAMES.L}`);
  });

  it('rejects wrong colour counts, bad edges and duplicated pieces', () => {
    const f = toFacelets(solvedState());
    expect(codes(set(f, 0, 'R'))).toContain('counts');
    expect(codes(f.slice(0, 53))).toEqual(['length']);
    expect(codes(set(f, 3, '?'))).toEqual(['chars']);
    // two identical edges: paint the UL edge like UR (U,R)
    const dup = set(set(f, 3, 'U'), 37, 'R');
    const errs = analyzeFacelets(dup).errors;
    expect(errs.some((e) => e.code === 'edge-duplicate' || e.code === 'edge-invalid')).toBe(true);
    // opposite colours on an edge
    expect(codes(set(set(f, 5, 'D'), 10, 'U'))).toEqual(expect.arrayContaining(['edge-invalid']));
  });

  it('rejects mirror-image centre schemes and repeated centres', () => {
    const f = toFacelets(solvedState());
    const swapped = set(set(f, 4, 'D'), 31, 'U'); // swap U and D centres only = mirror cube
    expect(codes(swapped)).toContain('centers');
    expect(codes(set(f, 13, 'U'))).toContain('centers');
  });

  it('validateState works directly on cubie states', () => {
    expect(validateState(solvedState())).toEqual([]);
    expect(validateState({ ...solvedState(), cp: [0, 0, 2, 3, 4, 5, 6, 7] })[0].code).toBe('permutation');
  });
});

describe('2x2 validation', () => {
  it('accepts every valid state, including cubes painted in any rotation', () => {
    for (let i = 0; i < 2000; i++) {
      let s = randomState2x2(rng);
      const rot = (['x', 'y', 'z'] as const).flatMap((r) => (rng() < 0.5 ? [r] : [])) as Move[];
      s = applyAlgorithm(s, [...rot, ...rot] as Move[]); // random whole-cube rotation
      const r = analyzeFacelets2x2(toFacelets24(s));
      expect(r.errors).toEqual([]);
      expect(r.state!.cp[6]).toBe(6);
      expect(r.state!.co[6]).toBe(0);
    }
  });
  it('fixed-scheme states round trip exactly', () => {
    for (let i = 0; i < 1000; i++) {
      const s = randomState2x2(rng);
      expect(statesEqual(fromFacelets2x2(toFacelets24(s)), s)).toBe(true);
    }
  });
  it('rejects a twisted corner, wrong counts and impossible corners with specific messages', () => {
    for (let c = 0; c < 8; c++) {
      if (c === 6) continue;
      const s = randomState2x2(rng);
      const co = [...s.co];
      co[c] = (co[c] + 1) % 3;
      const r = analyzeFacelets2x2(toFacelets24(mut(s, { co })));
      expect(r.errors.map((e) => e.code)).toEqual(['corner-twist']);
    }
    const f = toFacelets24(solvedState());
    expect(analyzeFacelets2x2(set(f, 0, 'R')).errors.some((e) => e.code === 'counts')).toBe(true);
    // URF corner = U(3) R(4) F(1): make it White + Red + Orange
    const bad = set(f, 8, 'L'); // 24-sticker index 8 = first sticker of the F face -> orange
    const r = analyzeFacelets2x2(bad);
    expect(r.state).toBeNull();
    expect(r.errors.length).toBeGreaterThan(0);
  });
  it('rejects a 2x2 whose DBL corner is impossible', () => {
    const f = toFacelets24(solvedState());
    // D face bottom-left (index 12+2) and L face bottom-right (16+3) and B face bottom-right (20+3)
    const bad = set(set(f, 14, 'U'), 23, 'D'); // D sticker white + B sticker yellow = opposite colours
    const r = analyzeFacelets2x2(bad);
    expect(r.state).toBeNull();
    expect(r.errors.some((e) => e.code === 'corner-invalid')).toBe(true);
  });
});
