import { useEffect, useState } from 'react';
import { useCubeStore } from './store';
import type { Move, Face } from '../model';

export function ScramblePanel() {
  const moveCount = useCubeStore((s) => s.moveCount);
  const moveHistory = useCubeStore((s) => s.moveHistory);
  const play = useCubeStore((s) => s.play);
  const undo = useCubeStore((s) => s.undo);
  const reset = useCubeStore((s) => s.reset);
  const scramble = useCubeStore((s) => s.scramble);
  const triggerSolve = useCubeStore((s) => s.triggerSolve);
  const isSolving = useCubeStore((s) => s.isSolving);
  const renderer = useCubeStore((s) => s.renderer);
  const controlMode = useCubeStore((s) => s.controlMode);
  const cubeSize = useCubeStore((s) => s.cubeSize);

  // Timer state
  const isTimerEnabled = useCubeStore((s) => s.isTimerEnabled);
  const toggleTimer = useCubeStore((s) => s.toggleTimer);
  const timerSeconds = useCubeStore((s) => s.timerSeconds);
  const setTimerSeconds = useCubeStore((s) => s.setTimerSeconds);
  const isTimerRunning = useCubeStore((s) => s.isTimerRunning);

  const [solveMode, setSolveMode] = useState<'quick' | 'learn'>('quick');

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, setTimerSeconds]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const MOVE_BUTTONS: { move: Move; face: Face; color: string }[] = [
    { move: 'U', face: 'U', color: '#ffffff' },
    { move: "U'", face: 'U', color: '#ffffff' },
    { move: 'D', face: 'D', color: '#eab308' },
    { move: "D'", face: 'D', color: '#eab308' },
    { move: 'L', face: 'L', color: '#ea580c' },
    { move: "L'", face: 'L', color: '#ea580c' },
    { move: 'R', face: 'R', color: '#dc2626' },
    { move: "R'", face: 'R', color: '#dc2626' },
    { move: 'F', face: 'F', color: '#16a34a' },
    { move: "F'", face: 'F', color: '#16a34a' },
    { move: 'B', face: 'B', color: '#2563eb' },
    { move: "B'", face: 'B', color: '#2563eb' },
  ];

  const getChipColorClass = (move: Move) => {
    const base = move[0];
    if (base === 'R') return 'chip-red';
    if (base === 'L') return 'chip-orange';
    if (base === 'F') return 'chip-green';
    if (base === 'B') return 'chip-blue';
    if (base === 'U') return 'chip-white';
    if (base === 'D') return 'chip-yellow';
    return 'chip-gray';
  };

  const handleMoveClick = (btnMove: Move) => {
    if (controlMode === 'view-relative' && renderer) {
      const actualMove = renderer.mapViewMove(btnMove);
      play(actualMove);
    } else {
      play(btnMove);
    }
  };

  return (
    <div className="scramble-panel">
      {/* Header matching Screenshot 2 */}
      <div className="scramble-header">
        <span className="moves-label">Moves</span>
        <div className="moves-counter-row">
          <span className="moves-count-number">{moveCount}</span>
          {isTimerEnabled && (
            <div className="timer-badge">
              <span className="timer-icon">⏱</span>
              <span>{formatTimer(timerSeconds)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Move chips history matching Screenshot 2 */}
      <div className="move-chips-container">
        {moveHistory.length === 0 ? (
          <span className="no-moves-placeholder">No moves made yet</span>
        ) : (
          moveHistory.slice(-18).map((m, idx) => (
            <span
              key={idx}
              className={`move-chip ${getChipColorClass(m)} ${idx === moveHistory.slice(-18).length - 1 ? 'current' : ''}`}
            >
              {m}
            </span>
          ))
        )}
      </div>

      {/* Scramble, Undo, Reset row matching Screenshot 2 */}
      <div className="scramble-controls-row">
        <button
          className="btn-scramble-big"
          onClick={() => scramble(cubeSize === 3 ? 25 : 11)}
        >
          Scramble
        </button>

        <button className="btn-icon-action" onClick={undo} title="Undo move (Backspace)">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>

        <button className="btn-icon-action" onClick={reset} title="Reset to solved state">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>
      </div>

      {/* Move Pad 2x6 grid matching Screenshot 2 */}
      <div className="move-pad-grid">
        {MOVE_BUTTONS.map((item) => (
          <button
            key={item.move}
            className="pad-move-btn"
            onClick={() => handleMoveClick(item.move)}
            aria-label={`Turn face ${item.move}`}
          >
            <span className="pad-swatch-dot" style={{ backgroundColor: item.color }} />
            <span className="pad-move-text">{item.move}</span>
          </button>
        ))}
      </div>

      {/* Checkbox and toggle row matching Screenshot 2 */}
      <div className="scramble-options-row">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={isTimerEnabled}
            onChange={toggleTimer}
          />
          Time my solve
        </label>

        <div className="solve-mode-toggle">
          <button
            className={`btn-mode-toggle ${solveMode === 'quick' ? 'active' : ''}`}
            onClick={() => setSolveMode('quick')}
          >
            Quick
          </button>
          <button
            className={`btn-mode-toggle ${solveMode === 'learn' ? 'active' : ''}`}
            onClick={() => setSolveMode('learn')}
          >
            Learn
          </button>
        </div>
      </div>

      {/* Big Solve this state button matching Screenshot 2 */}
      <button
        className="btn-solve-state"
        onClick={() => triggerSolve(solveMode)}
        disabled={isSolving}
      >
        {isSolving ? 'Solving in background...' : 'Solve this state'}
      </button>

      {/* Footer hint text matching Screenshot 2 */}
      <p className="scramble-footer-hint">
        Drag a face to turn it, drag the background to rotate the cube. Keyboard: U D L R F B turn a face, add Shift to turn it counter-clockwise, Backspace undoes.
      </p>
    </div>
  );
}
