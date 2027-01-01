import type { CubeState } from '../model/types';
import { isSolved } from '../model/cube';
import { isSolved2x2 } from '../model/cube2x2';

export interface LessonAlgorithm {
  name: string;
  alg: string;
  explanation: string;
}

export interface LessonStep {
  id: string;
  size: 2 | 3;
  stepNumber: number;
  title: string;
  subtitle: string;
  explanation: string;
  algorithms: LessonAlgorithm[];
  setupScramble: string;
  isComplete: (state: CubeState) => boolean;
  hint: string;
}

export const LESSONS_3X3: LessonStep[] = [
  {
    id: '3x3-step-1',
    size: 3,
    stepNumber: 1,
    title: 'First Layer (White Cross & Corners)',
    subtitle: 'Build a solid white base with matching side edges and corners.',
    explanation:
      'Start by forming the white cross on the bottom (or top) face, making sure the side stickers of each white edge match the centre pieces. Next, insert the four white corner pieces using the Right-Hand algorithm (R U R\' U\') until all corners are correctly oriented.',
    algorithms: [
      {
        name: 'Right-Hand Algorithm (Sexy Move)',
        alg: "R U R' U'",
        explanation: 'The fundamental 4-move building block: inserts and twists a corner piece into its slot.',
      },
      {
        name: 'Left-Hand Algorithm',
        alg: "L' U' L U",
        explanation: 'Mirrored 4-move trigger when the piece is on the left side.',
      },
    ],
    setupScramble: "F2 R2 U2 R2 F2 U' R U R' U'",
    isComplete: (state: CubeState) => {
      // First layer check: D face (yellow/white bottom)
      // Check if cp[4..7] and ep[4..7] are solved
      return state.cp[4] === 4 && state.co[4] === 0 &&
             state.cp[5] === 5 && state.co[5] === 0 &&
             state.cp[6] === 6 && state.co[6] === 0 &&
             state.cp[7] === 7 && state.co[7] === 0 &&
             state.ep[4] === 4 && state.eo[4] === 0 &&
             state.ep[5] === 5 && state.eo[5] === 0 &&
             state.ep[6] === 6 && state.eo[6] === 0 &&
             state.ep[7] === 7 && state.eo[7] === 0;
    },
    hint: "Use R U R' U' repeatedly to insert the target corner into the bottom layer.",
  },
  {
    id: '3x3-step-2',
    size: 3,
    stepNumber: 2,
    title: 'Second Layer (Middle-Layer Edges)',
    subtitle: 'Slot the 4 non-yellow equatorial edge pieces into place.',
    explanation:
      'Look at the top layer for edges without yellow. Align the front colour with its matching centre. If the edge needs to move to the right slot, use the Right Insertion algorithm. If it needs to move to the left slot, use the Left Insertion algorithm.',
    algorithms: [
      {
        name: 'Right Edge Insertion',
        alg: "U R U' R' U' F' U F",
        explanation: 'Pushes the top edge down into the right-front equator slot.',
      },
      {
        name: 'Left Edge Insertion',
        alg: "U' L' U L U F U' F'",
        explanation: 'Pushes the top edge down into the left-front equator slot.',
      },
    ],
    setupScramble: "U R U' R' U' F' U F",
    isComplete: (state: CubeState) => {
      // First 2 layers (F2L) edges solved: ep[4..11]
      return state.ep[8] === 8 && state.eo[8] === 0 &&
             state.ep[9] === 9 && state.eo[9] === 0 &&
             state.ep[10] === 10 && state.eo[10] === 0 &&
             state.ep[11] === 11 && state.eo[11] === 0;
    },
    hint: "Position the edge above its center, turn U away from target, then do Right or Left trigger.",
  },
  {
    id: '3x3-step-3',
    size: 3,
    stepNumber: 3,
    title: 'Last Layer (Yellow Face & Permutation)',
    subtitle: 'Create yellow cross, orient yellow face, and permute all corners and edges.',
    explanation:
      'First form the Yellow Cross using F R U R\' U\' F\'. Next, orient all yellow corners using the Sune algorithm (R U R\' U R U2 R\'). Finally, position the corners and edges to complete the entire puzzle.',
    algorithms: [
      {
        name: 'Yellow Cross Algorithm',
        alg: "F R U R' U' F'",
        explanation: 'Flips top edges without disturbing the bottom two layers.',
      },
      {
        name: 'Sune (Yellow Face Orientation)',
        alg: "R U R' U R U2 R'",
        explanation: 'Rotates top corners so all yellow stickers face upwards.',
      },
      {
        name: 'Corner Permutation (A-Perm/T-Perm)',
        alg: "R U R' U' R' F R2 U' R' U' R U R' F'",
        explanation: 'Swaps adjacent corners into their correct positions.',
      },
    ],
    setupScramble: "F R U R' U' F' R U R' U R U2 R'",
    isComplete: (state: CubeState) => isSolved(state),
    hint: "Use F R U R' U' F' for the cross, then R U R' U R U2 R' to orient the yellow corners.",
  },
];

export const LESSONS_2X2: LessonStep[] = [
  {
    id: '2x2-step-1',
    size: 2,
    stepNumber: 1,
    title: 'First Layer (Bottom Face)',
    subtitle: 'Solve one solid face while matching all adjacent lateral colours.',
    explanation:
      'Choose a starting color (usually White). Place 4 corners together such that their bottom stickers are all White AND the adjacent side stickers match. Use the Sexy Move (R U R\' U\') to slot and orient each corner.',
    algorithms: [
      {
        name: 'Corner Insertion Trigger',
        alg: "R U R' U'",
        explanation: 'Inserts and twists the top-right corner into the bottom layer.',
      },
    ],
    setupScramble: "R U R' U'",
    isComplete: (state: CubeState) => {
      return state.cp[4] === 4 && state.co[4] === 0 &&
             state.cp[5] === 5 && state.co[5] === 0 &&
             state.cp[6] === 6 && state.co[6] === 0 &&
             state.cp[7] === 7 && state.co[7] === 0;
    },
    hint: "Keep the white face down and repeat R U R' U' until the corner is oriented.",
  },
  {
    id: '2x2-step-2',
    size: 2,
    stepNumber: 2,
    title: 'Orient Last Layer (OLL)',
    subtitle: 'Make the entire top face one uniform colour (Yellow).',
    explanation:
      'With the bottom layer solved, look at the top face. Apply the Sune algorithm to twist top corners until the entire top surface is Yellow.',
    algorithms: [
      {
        name: 'Sune Algorithm',
        alg: "R U R' U R U2 R'",
        explanation: 'Twists three corners counter-clockwise while preserving the solved bottom layer.',
      },
      {
        name: 'Anti-Sune',
        alg: "R U2 R' U' R U' R'",
        explanation: 'Twists corners in the opposite direction.',
      },
    ],
    setupScramble: "R U R' U R U2 R'",
    isComplete: (state: CubeState) => {
      return state.co[0] === 0 && state.co[1] === 0 && state.co[2] === 0 && state.co[3] === 0;
    },
    hint: "Hold the cube so one yellow sticker is at top-front-left, then execute Sune (R U R' U R U2 R').",
  },
  {
    id: '2x2-step-3',
    size: 2,
    stepNumber: 3,
    title: 'Permute Last Layer (PBL)',
    subtitle: 'Swap the remaining corners into their correct positions to finish.',
    explanation:
      'Check if any side has two matching colours (called "headlights"). Place headlights at the back and perform the T-Perm. If no headlights exist, perform the algorithm once to create them, then once more to solve.',
    algorithms: [
      {
        name: 'Adjacent Swap (T-Perm)',
        alg: "R U R' U' R' F R2 U' R' U' R U R' F'",
        explanation: 'Swaps the two top-right corners while keeping the rest intact.',
      },
    ],
    setupScramble: "R U R' U' R' F R2 U' R' U' R U R' F'",
    isComplete: (state: CubeState) => isSolved2x2(state),
    hint: "Put matching side corners at the back and execute R U R' U' R' F R2 U' R' U' R U R' F'.",
  },
];
