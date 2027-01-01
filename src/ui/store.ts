import { create } from 'zustand';
import {
  applyMove,
  randomScramble,
  randomScramble2x2,
  solvedState,
  toFacelets,
  toFacelets24,
  analyzeFacelets,
  analyzeFacelets2x2,
  getStickerConstraints3x3,
  getStickerConstraints2x2,
  type CubeState,
  type Move,
  type Face,
  type CubeError,
} from '../model';
import { solveAsync } from '../workers/workerClient';
import type { SolveStage } from '../solvers/solver2x2Beginner';
import type { CubeRenderer } from '../render';

export type TabType = '3d' | 'flat' | 'scramble' | 'scan' | 'roadmap';
export type ControlMode = 'view-relative' | 'standard';
export type Language = 'en' | 'hi' | 'gu';

interface CubeStore {
  // Mode & configuration
  cubeSize: 2 | 3;
  currentTab: TabType;
  workflowStep: 1 | 2 | 3; // 1 Paint, 2 Solve, 3 Follow
  controlMode: ControlMode;
  language: Language;

  // Cube state & rendering
  state: CubeState;
  renderer: CubeRenderer | null;
  speed: number;
  moveCount: number;
  moveHistory: Move[];
  lastMoveAction: { move: Move; timestamp: number } | null;

  // Paint mode
  facelets54: string;
  facelets24: string;
  selectedColor: Face | 'ERASER';
  selectedStickerIdx: number;
  validationErrors: CubeError[];

  // Solver & Follow playback
  isSolving: boolean;
  solveError: string | null;
  solution: Move[];
  solutionStages: SolveStage[];
  currentMoveIndex: number;
  isPlaying: boolean;

  // Timer
  isTimerEnabled: boolean;
  timerSeconds: number;
  isTimerRunning: boolean;

  // Actions
  setRenderer: (r: CubeRenderer | null) => void;
  setCubeSize: (size: 2 | 3) => void;
  setCurrentTab: (tab: TabType) => void;
  setWorkflowStep: (step: 1 | 2 | 3) => void;
  setControlMode: (mode: ControlMode) => void;
  setLanguage: (lang: Language) => void;
  setSpeed: (speed: number) => void;

  play: (move: Move) => void;
  undo: () => void;
  scramble: (n?: number) => void;
  reset: () => void;

  // Paint actions
  setSelectedColor: (c: Face | 'ERASER') => void;
  setSelectedStickerIdx: (idx: number) => void;
  paintSticker: (idx: number, faceOrColor?: Face | 'ERASER') => void;
  clearColors: () => void;
  fillSolved: () => void;
  autoFillPossible: () => void;

  // Solve actions
  triggerSolve: (mode: 'quick' | 'learn') => Promise<void>;
  stepForward: () => void;
  stepBackward: () => void;
  jumpToStep: (idx: number) => void;
  playSolution: () => void;
  pauseSolution: () => void;
  restartSolution: () => void;

  // Timer
  toggleTimer: () => void;
  setTimerSeconds: (s: number | ((prev: number) => number)) => void;
}

export const useCubeStore = create<CubeStore>((set, get) => ({
  cubeSize: 3,
  currentTab: '3d',
  workflowStep: 2,
  controlMode: 'standard',
  language: 'en',

  state: solvedState(),
  renderer: null,
  speed: 1,
  moveCount: 0,
  moveHistory: [],
  lastMoveAction: null,

  facelets54: toFacelets(solvedState()),
  facelets24: toFacelets24(solvedState()),
  selectedColor: 'U',
  selectedStickerIdx: -1,
  validationErrors: [],

  isSolving: false,
  solveError: null,
  solution: [],
  solutionStages: [],
  currentMoveIndex: 0,
  isPlaying: false,

  isTimerEnabled: false,
  timerSeconds: 0,
  isTimerRunning: false,

  setRenderer: (renderer) => {
    if (renderer) {
      renderer.cube.setSize(get().cubeSize);
      renderer.cube.setState(get().state);
      renderer.cube.speed = get().speed;
    }
    set({ renderer });
  },

  setCubeSize: (size) => {
    const s = solvedState();
    const f54 = toFacelets(s);
    const f24 = toFacelets24(s);

    set({
      cubeSize: size,
      state: s,
      moveCount: 0,
      moveHistory: [],
      lastMoveAction: null,
      solution: [],
      solutionStages: [],
      currentMoveIndex: 0,
      isPlaying: false,
      facelets54: f54,
      facelets24: f24,
      selectedStickerIdx: -1,
      validationErrors: [],
    });

    const r = get().renderer;
    if (r) {
      r.setSize(size);
      r.cube.setState(s);
    }
  },

  setCurrentTab: (tab) => {
    set({ currentTab: tab });
  },

  setWorkflowStep: (step) => {
    set({ workflowStep: step });
  },

  setControlMode: (mode) => {
    set({ controlMode: mode });
  },

  setLanguage: (lang) => {
    set({ language: lang });
  },

  setSpeed: (speed) => {
    set({ speed });
    const r = get().renderer;
    if (r) r.cube.speed = speed;
  },

  play: (move) => {
    const next = applyMove(get().state, move);
    const f54 = toFacelets(next);
    const f24 = toFacelets24(next);

    set((s) => ({
      state: next,
      moveCount: s.moveCount + 1,
      moveHistory: [...s.moveHistory, move],
      lastMoveAction: { move, timestamp: Date.now() },
      facelets54: f54,
      facelets24: f24,
    }));

    get().renderer?.cube.enqueue(move, next);
  },

  undo: () => {
    const history = get().moveHistory;
    if (history.length === 0) return;
    const lastM = history[history.length - 1];
    const nextHistory = history.slice(0, -1);

    let current = solvedState();
    for (const m of nextHistory) {
      current = applyMove(current, m);
    }

    const f54 = toFacelets(current);
    const f24 = toFacelets24(current);

    // Inverse of last move
    const invMove: Move = lastM.endsWith('2')
      ? lastM
      : lastM.includes("'")
      ? (lastM.replace("'", '') as Move)
      : (`${lastM}'` as Move);

    set({
      state: current,
      moveCount: nextHistory.length,
      moveHistory: nextHistory,
      lastMoveAction: { move: invMove, timestamp: Date.now() },
      facelets54: f54,
      facelets24: f24,
    });

    get().renderer?.cube.setState(current);
  },

  scramble: (n = 25) => {
    const size = get().cubeSize;
    const moves = size === 3 ? randomScramble(n, 3) : randomScramble2x2(11);

    let curr = get().state;
    for (const m of moves) {
      curr = applyMove(curr, m);
      get().renderer?.cube.enqueue(m, curr);
    }

    const f54 = toFacelets(curr);
    const f24 = toFacelets24(curr);

    set({
      state: curr,
      moveCount: 0,
      moveHistory: [...moves],
      facelets54: f54,
      facelets24: f24,
      solution: [],
      solutionStages: [],
      currentMoveIndex: 0,
      isPlaying: false,
      workflowStep: 2,
    });
  },

  reset: () => {
    const fresh = solvedState();
    const f54 = toFacelets(fresh);
    const f24 = toFacelets24(fresh);

    set({
      state: fresh,
      moveCount: 0,
      moveHistory: [],
      facelets54: f54,
      facelets24: f24,
      solution: [],
      solutionStages: [],
      currentMoveIndex: 0,
      isPlaying: false,
      validationErrors: [],
      solveError: null,
    });

    get().renderer?.cube.setState(fresh);
    get().renderer?.showMoveIndicator(null);
  },

  setSelectedColor: (c) => set({ selectedColor: c }),
  setSelectedStickerIdx: (idx) => set({ selectedStickerIdx: idx }),

  paintSticker: (idx, forcedColor) => {
    const { cubeSize, selectedColor, facelets54, facelets24 } = get();
    const colorToApply = forcedColor ?? selectedColor;
    const isEraser = colorToApply === 'ERASER';

    if (cubeSize === 3) {
      // Centers are fixed in 3x3
      if ([4, 13, 22, 31, 40, 49].includes(idx)) return;

      const chars = facelets54.split('');
      chars[idx] = isEraser ? '?' : colorToApply;
      const nextF54 = chars.join('');

      // Analyze validity
      const analysis = analyzeFacelets(nextF54);

      set({
        facelets54: nextF54,
        selectedStickerIdx: idx,
        validationErrors: analysis.errors,
      });

      if (analysis.state) {
        set({ state: analysis.state });
      }

      get().renderer?.cube.setFaceletsDirect(nextF54);
    } else {
      const chars = facelets24.split('');
      chars[idx] = isEraser ? '?' : colorToApply;
      const nextF24 = chars.join('');

      const analysis = analyzeFacelets2x2(nextF24);

      set({
        facelets24: nextF24,
        selectedStickerIdx: idx,
        validationErrors: analysis.errors,
      });

      if (analysis.state) {
        set({ state: analysis.state });
      }

      get().renderer?.cube.setFaceletsDirect(nextF24);
    }
  },

  clearColors: () => {
    const { cubeSize } = get();
    if (cubeSize === 3) {
      // Clear all except centers
      const chars = new Array(54).fill('?');
      const centers = [
        { idx: 4, col: 'U' },
        { idx: 13, col: 'R' },
        { idx: 22, col: 'F' },
        { idx: 31, col: 'D' },
        { idx: 40, col: 'L' },
        { idx: 49, col: 'B' },
      ];
      centers.forEach((c) => (chars[c.idx] = c.col));
      const nextF = chars.join('');
      set({ facelets54: nextF, validationErrors: [] });
      get().renderer?.cube.setFaceletsDirect(nextF);
    } else {
      const nextF = '?'.repeat(24);
      set({ facelets24: nextF, validationErrors: [] });
      get().renderer?.cube.setFaceletsDirect(nextF);
    }
  },

  fillSolved: () => {
    const s = solvedState();
    const f54 = toFacelets(s);
    const f24 = toFacelets24(s);
    set({
      state: s,
      facelets54: f54,
      facelets24: f24,
      validationErrors: [],
    });
    get().renderer?.cube.setState(s);
  },

  autoFillPossible: () => {
    const { cubeSize, facelets54, facelets24 } = get();
    if (cubeSize === 3) {
      const chars = facelets54.split('');
      let changed = false;
      for (let i = 0; i < 54; i++) {
        if (chars[i] === '?') {
          const c = getStickerConstraints3x3(chars.join(''), i);
          if (c.allowed.length === 1) {
            chars[i] = c.allowed[0];
            changed = true;
          }
        }
      }
      if (changed) {
        const nextF = chars.join('');
        set({ facelets54: nextF });
        get().renderer?.cube.setFaceletsDirect(nextF);
      }
    } else {
      const chars = facelets24.split('');
      let changed = false;
      for (let i = 0; i < 24; i++) {
        if (chars[i] === '?') {
          const c = getStickerConstraints2x2(chars.join(''), i);
          if (c.allowed.length === 1) {
            chars[i] = c.allowed[0];
            changed = true;
          }
        }
      }
      if (changed) {
        const nextF = chars.join('');
        set({ facelets24: nextF });
        get().renderer?.cube.setFaceletsDirect(nextF);
      }
    }
  },

  triggerSolve: async (mode) => {
    const { cubeSize, state, facelets54, facelets24 } = get();

    // Verify state first
    let validatedState = state;
    if (cubeSize === 3) {
      const analysis = analyzeFacelets(facelets54);
      if (analysis.errors.length > 0 || !analysis.state) {
        set({
          validationErrors: analysis.errors,
          solveError: analysis.errors[0]?.message ?? 'Invalid cube state.',
        });
        return;
      }
      validatedState = analysis.state;
    } else {
      const analysis = analyzeFacelets2x2(facelets24);
      if (analysis.errors.length > 0 || !analysis.state) {
        set({
          validationErrors: analysis.errors,
          solveError: analysis.errors[0]?.message ?? 'Invalid cube state.',
        });
        return;
      }
      validatedState = analysis.state;
    }

    set({ isSolving: true, solveError: null, validationErrors: [] });

    try {
      const result = await solveAsync({
        size: cubeSize,
        mode,
        state: validatedState,
      });

      set({
        isSolving: false,
        solution: result.solution,
        solutionStages: result.stages ?? [],
        currentMoveIndex: 0,
        workflowStep: 3, // Go to Follow mode
      });

      // Update 3D arrow
      if (result.solution.length > 0) {
        get().renderer?.showMoveIndicator(result.solution[0]);
      }
    } catch (err: unknown) {
      set({
        isSolving: false,
        solveError: err instanceof Error ? err.message : String(err),
      });
    }
  },

  stepForward: () => {
    const { solution, currentMoveIndex, state } = get();
    if (currentMoveIndex >= solution.length) return;

    const move = solution[currentMoveIndex];
    const nextState = applyMove(state, move);
    const nextIdx = currentMoveIndex + 1;

    set({
      state: nextState,
      currentMoveIndex: nextIdx,
      facelets54: toFacelets(nextState),
      facelets24: toFacelets24(nextState),
      lastMoveAction: { move, timestamp: Date.now() },
    });

    get().renderer?.cube.enqueue(move, nextState);
    const nextMove = nextIdx < solution.length ? solution[nextIdx] : null;
    get().renderer?.showMoveIndicator(nextMove);
  },

  stepBackward: () => {
    const { currentMoveIndex } = get();
    if (currentMoveIndex <= 0) return;

    get().jumpToStep(currentMoveIndex - 1);
  },

  jumpToStep: (targetIdx) => {
    const { solution } = get();
    if (targetIdx < 0 || targetIdx > solution.length) return;

    const diff = targetIdx - get().currentMoveIndex;
    if (diff === 1) {
      get().stepForward();
      return;
    }

    // Direct step application:
    let curr = get().state;
    if (diff > 0) {
      for (let i = get().currentMoveIndex; i < targetIdx; i++) {
        curr = applyMove(curr, solution[i]);
      }
    } else {
      // Revert moves
      const INVERSE: Record<string, Move> = {
        U: "U'", "U'": 'U', U2: 'U2',
        D: "D'", "D'": 'D', D2: 'D2',
        L: "L'", "L'": 'L', L2: 'L2',
        R: "R'", "R'": 'R', R2: 'R2',
        F: "F'", "F'": 'F', F2: 'F2',
        B: "B'", "B'": 'B', B2: 'B2',
      };
      for (let i = get().currentMoveIndex - 1; i >= targetIdx; i--) {
        const m = solution[i];
        const inv = INVERSE[m] ?? m;
        curr = applyMove(curr, inv);
      }
    }

    set({
      state: curr,
      currentMoveIndex: targetIdx,
      facelets54: toFacelets(curr),
      facelets24: toFacelets24(curr),
    });

    get().renderer?.cube.setState(curr);
    const nextMove = targetIdx < solution.length ? solution[targetIdx] : null;
    get().renderer?.showMoveIndicator(nextMove);
  },

  playSolution: () => {
    set({ isPlaying: true });
    const tick = () => {
      const { isPlaying, currentMoveIndex, solution } = get();
      if (!isPlaying || currentMoveIndex >= solution.length) {
        set({ isPlaying: false });
        return;
      }
      get().stepForward();
      const delay = Math.max(150, 600 / get().speed);
      setTimeout(tick, delay);
    };
    tick();
  },

  pauseSolution: () => {
    set({ isPlaying: false });
  },

  restartSolution: () => {
    get().pauseSolution();
    get().jumpToStep(0);
  },

  toggleTimer: () => {
    const running = !get().isTimerRunning;
    set({ isTimerRunning: running, isTimerEnabled: true });
  },

  setTimerSeconds: (arg) => {
    set((s) => ({
      timerSeconds: typeof arg === 'function' ? arg(s.timerSeconds) : arg,
    }));
  },
}));
