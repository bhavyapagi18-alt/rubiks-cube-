import { describe, expect, it } from 'vitest';
import {
  computePaintCounts,
  getStickerConstraints3x3,
  getStickerConstraints2x2,
  solvedState,
  toFacelets,
} from '../src/model';

describe('paint constraints', () => {
  it('computes correct counts for solved cube', () => {
    const f54 = toFacelets(solvedState());
    const counts3 = computePaintCounts(f54, 3);
    expect(counts3.totalRemaining).toBe(0);
    expect(counts3.counts.U).toBe(9);

    const f24 = 'UUUURRRRFFFFDDDDLLLLBBBB';
    const counts2 = computePaintCounts(f24, 2);
    expect(counts2.totalRemaining).toBe(0);
    expect(counts2.counts.U).toBe(4);
  });

  it('blocks opposite colours on corners', () => {
    // Start with all '?'
    const unpainted = '?'.repeat(54);
    // Paint U9 as 'U' (White)
    const chars = unpainted.split('');
    chars[8] = 'U'; // URF corner, U sticker
    const partial = chars.join('');

    // Now test sticker 9 (R1, R sticker of URF corner)
    const constraint = getStickerConstraints3x3(partial, 9);
    // 'D' (Yellow) is opposite to 'U' (White), so 'D' must be blocked!
    expect(constraint.allowed).not.toContain('D');
    expect(constraint.blockedReasons.D).toMatch(/opposite/i);
    // 'U' itself must also be blocked because corner cannot repeat a colour
    expect(constraint.allowed).not.toContain('U');
    expect(constraint.blockedReasons.U).toMatch(/cannot have two/i);
  });

  it('blocks colours exceeding quota on 2x2', () => {
    // 4 'U's already painted
    const partial = 'UUUU????????????????????';
    const constraint = getStickerConstraints2x2(partial, 4); // slot 4 (first R sticker)
    expect(constraint.allowed).not.toContain('U');
    expect(constraint.blockedReasons.U).toMatch(/maximum/i);
  });
});
