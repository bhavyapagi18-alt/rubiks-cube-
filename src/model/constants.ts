/**
 * CUBE CONSTANTS - the single source of truth for piece numbering and facelet layout.
 *
 * Conventions (identical to Kociemba's / cubejs, so the two-phase solver can consume them):
 *
 *  Faces / colour letters:   U R F D L B   (a "colour" in the model is the letter of the face
 *                            it belongs to on a solved cube; the UI maps real colours -> letters).
 *
 *  Facelet string (54 chars) = U1..U9 R1..R9 F1..F9 D1..D9 L1..L9 B1..B9, each face read
 *  row by row as seen from OUTSIDE the cube:
 *      U: viewed from above, B edge at the top      R: viewed from right, U on top
 *      F: viewed from front, U on top               D: viewed from below, F edge at the top
 *      L: viewed from left,  U on top               B: viewed from behind, U on top
 *
 *  Corner positions (0-7): URF UFL ULB UBR DFR DLF DBL DRB
 *  Edge positions (0-11):  UR UF UL UB DR DF DL DB FR FL BL BR
 *
 *  Corner stickers are listed CLOCKWISE (seen from outside the corner), starting with the
 *  sticker that sits on the U/D face. Twist 0 = that sticker is on U/D.
 *  Edge stickers are listed in the order below. Flip 0 = first sticker on the "primary" face.
 */

export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
export type Face = (typeof FACES)[number];

/** Opposite face for each face letter. */
export const OPPOSITE: Record<Face, Face> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' };

export const CORNER_NAMES = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
export const EDGE_NAMES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'] as const;

/** Index of the first facelet of each face inside the 54-char string. */
const OFF: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };
/** Facelet index of sticker n (1..9) of face f. */
const fl = (f: Face, n: number): number => OFF[f] + n - 1;

/** The 3 facelet indices of each corner position, clockwise, U/D sticker first. */
export const CORNER_FACELETS: readonly (readonly [number, number, number])[] = [
  [fl('U', 9), fl('R', 1), fl('F', 3)], // URF
  [fl('U', 7), fl('F', 1), fl('L', 3)], // UFL
  [fl('U', 1), fl('L', 1), fl('B', 3)], // ULB
  [fl('U', 3), fl('B', 1), fl('R', 3)], // UBR
  [fl('D', 3), fl('F', 9), fl('R', 7)], // DFR
  [fl('D', 1), fl('L', 9), fl('F', 7)], // DLF
  [fl('D', 7), fl('B', 9), fl('L', 7)], // DBL
  [fl('D', 9), fl('R', 9), fl('B', 7)], // DRB
];

/** The 2 facelet indices of each edge position. */
export const EDGE_FACELETS: readonly (readonly [number, number])[] = [
  [fl('U', 6), fl('R', 2)], // UR
  [fl('U', 8), fl('F', 2)], // UF
  [fl('U', 4), fl('L', 2)], // UL
  [fl('U', 2), fl('B', 2)], // UB
  [fl('D', 6), fl('R', 8)], // DR
  [fl('D', 2), fl('F', 8)], // DF
  [fl('D', 4), fl('L', 8)], // DL
  [fl('D', 8), fl('B', 8)], // DB
  [fl('F', 6), fl('R', 4)], // FR
  [fl('F', 4), fl('L', 6)], // FL
  [fl('B', 6), fl('L', 4)], // BL
  [fl('B', 4), fl('R', 6)], // BR
];

/** Facelet index of each centre, indexed by face position (U R F D L B). */
export const CENTER_FACELETS: readonly number[] = FACES.map((f) => fl(f, 5));

/** Colours of each corner piece, clockwise, U/D colour first (matches CORNER_FACELETS). */
export const CORNER_COLORS: readonly (readonly [Face, Face, Face])[] = [
  ['U', 'R', 'F'],
  ['U', 'F', 'L'],
  ['U', 'L', 'B'],
  ['U', 'B', 'R'],
  ['D', 'F', 'R'],
  ['D', 'L', 'F'],
  ['D', 'B', 'L'],
  ['D', 'R', 'B'],
];

/** Colours of each edge piece (matches EDGE_FACELETS). */
export const EDGE_COLORS: readonly (readonly [Face, Face])[] = [
  ['U', 'R'],
  ['U', 'F'],
  ['U', 'L'],
  ['U', 'B'],
  ['D', 'R'],
  ['D', 'F'],
  ['D', 'L'],
  ['D', 'B'],
  ['F', 'R'],
  ['F', 'L'],
  ['B', 'L'],
  ['B', 'R'],
];

/** Default colour names for messages (standard scheme: white up, green front). */
export const DEFAULT_COLOR_NAMES: Record<Face, string> = {
  U: 'White',
  R: 'Red',
  F: 'Green',
  D: 'Yellow',
  L: 'Orange',
  B: 'Blue',
};

/**
 * 2x2 facelets: 24 stickers = the 4 corner stickers of every face, in order U R F D L B,
 * each face row by row ( [top-left, top-right, bottom-left, bottom-right] ).
 * FACELET24_TO_54[i] gives the matching index in the 54-sticker layout.
 */
export const FACELET24_TO_54: readonly number[] = FACES.flatMap((f) => [
  OFF[f],
  OFF[f] + 2,
  OFF[f] + 6,
  OFF[f] + 8,
]);
/** Inverse of FACELET24_TO_54 (-1 for non-corner facelets). */
export const FACELET54_TO_24: readonly number[] = Array.from({ length: 54 }, (_, i) =>
  FACELET24_TO_54.indexOf(i),
);
