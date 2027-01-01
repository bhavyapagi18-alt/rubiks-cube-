import { describe, expect, it } from 'vitest';
import { MOVE_TABLES, MOVES_2X2 } from '../src/model';

/**
 * Breadth-first search of the whole 2x2 state space (DBL fixed, moves R U F + 2 + ').
 * Verifies: exactly 3,674,160 reachable states and God's number 11 in the half-turn metric.
 */
const POS7 = [0, 1, 2, 3, 4, 5, 7];
const PIECE_ID = [0, 1, 2, 3, 4, 5, -1, 6];
const TABLES = MOVES_2X2.map((m) => MOVE_TABLES[m]);

function encode(cp: Int8Array, co: Int8Array): number {
  let rank = 0;
  for (let i = 0; i < 7; i++) {
    const a = PIECE_ID[cp[POS7[i]]];
    let c = 0;
    for (let j = i + 1; j < 7; j++) if (PIECE_ID[cp[POS7[j]]] < a) c++;
    rank = rank * (7 - i) + c;
  }
  let o = 0;
  for (let i = 0; i < 6; i++) o = o * 3 + co[POS7[i]];
  return rank * 729 + o;
}

function decode(idx: number, cp: Int8Array, co: Int8Array): void {
  let o = idx % 729;
  let rank = (idx - o) / 729;
  let sum = 0;
  for (let i = 5; i >= 0; i--) {
    co[POS7[i]] = o % 3;
    sum += o % 3;
    o = (o - (o % 3)) / 3;
  }
  co[7] = (3 - (sum % 3)) % 3;
  const code = new Array<number>(7);
  for (let i = 6; i >= 0; i--) {
    const radix = 7 - i;
    code[i] = rank % radix;
    rank = (rank - code[i]) / radix;
  }
  const avail = [0, 1, 2, 3, 4, 5, 7];
  for (let i = 0; i < 7; i++) cp[POS7[i]] = avail.splice(code[i], 1)[0];
  cp[6] = 6;
  co[6] = 0;
}

describe('2x2 state space', () => {
  it('has exactly 3,674,160 reachable states and diameter 11 (half-turn metric)', () => {
    const TOTAL = 5040 * 729;
    const dist = new Int8Array(TOTAL).fill(-1);
    const cp = new Int8Array(8);
    const co = new Int8Array(8);
    const ncp = new Int8Array(8);
    const nco = new Int8Array(8);
    for (let i = 0; i < 8; i++) cp[i] = i;
    co.fill(0);
    let frontier = [encode(cp, co)];
    dist[frontier[0]] = 0;
    let total = 1;
    let depth = 0;
    const perDepth = [1];
    while (frontier.length) {
      const next: number[] = [];
      for (const idx of frontier) {
        decode(idx, cp, co);
        for (const t of TABLES) {
          for (let i = 0; i < 8; i++) {
            ncp[i] = cp[t.cp[i]];
            nco[i] = (co[t.cp[i]] + t.co[i]) % 3;
          }
          const k = encode(ncp, nco);
          if (dist[k] === -1) {
            dist[k] = depth + 1;
            next.push(k);
          }
        }
      }
      if (next.length) perDepth.push(next.length);
      total += next.length;
      frontier = next;
      depth++;
    }
    expect(total).toBe(3_674_160);
    expect(perDepth.length - 1).toBe(11);
    // well-known 2x2 distance distribution (half-turn metric)
    expect(perDepth).toEqual([1, 9, 54, 321, 1847, 9992, 50136, 227536, 870072, 1887748, 623800, 2644]);
  }, 180_000);
});
