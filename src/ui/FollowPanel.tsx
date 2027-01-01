import { useCubeStore } from './store';
import type { Move } from '../model';

export function FollowPanel() {
  const solution = useCubeStore((s) => s.solution);
  const solutionStages = useCubeStore((s) => s.solutionStages);
  const currentMoveIndex = useCubeStore((s) => s.currentMoveIndex);
  const isPlaying = useCubeStore((s) => s.isPlaying);
  const speed = useCubeStore((s) => s.speed);
  const setSpeed = useCubeStore((s) => s.setSpeed);
  const stepForward = useCubeStore((s) => s.stepForward);
  const stepBackward = useCubeStore((s) => s.stepBackward);
  const playSolution = useCubeStore((s) => s.playSolution);
  const pauseSolution = useCubeStore((s) => s.pauseSolution);
  const restartSolution = useCubeStore((s) => s.restartSolution);
  const jumpToStep = useCubeStore((s) => s.jumpToStep);
  const setWorkflowStep = useCubeStore((s) => s.setWorkflowStep);

  const isCompleted = currentMoveIndex >= solution.length && solution.length > 0;
  const currentMove: Move | null = !isCompleted && solution[currentMoveIndex] ? solution[currentMoveIndex] : null;

  // Plain language move explanation
  const getMoveExplanation = (m: Move | null): string => {
    if (!m) return isCompleted ? 'Cube is fully solved!' : 'Ready to start';
    const base = m[0];
    const isPrime = m.endsWith("'");
    const isDouble = m.endsWith('2');

    const faceName: Record<string, string> = {
      U: 'top (Up)',
      D: 'bottom (Down)',
      L: 'left (Left)',
      R: 'right (Right)',
      F: 'front (Front)',
      B: 'back (Back)',
      M: 'middle (M)',
      E: 'equator (E)',
      S: 'standing (S)',
    };

    const direction = isDouble ? '180 degrees (half turn)' : isPrime ? 'counter-clockwise' : 'clockwise';
    return `Turn the ${faceName[base] ?? base} face ${direction}.`;
  };

  // Find active stage name
  let count = 0;
  let activeStageName = '';
  for (const st of solutionStages) {
    if (currentMoveIndex >= count && currentMoveIndex < count + st.moves.length) {
      activeStageName = st.name;
      break;
    }
    count += st.moves.length;
  }

  return (
    <div className="follow-panel">
      {/* Current Move Hero display */}
      <div className="move-hero-card">
        {activeStageName && (
          <span className="compass-face-badge" style={{ color: '#60a5fa', marginBottom: '4px' }}>
            {activeStageName}
          </span>
        )}
        <div className="move-symbol-big">
          {isCompleted ? '🎉' : currentMove ?? '—'}
        </div>
        <p className="move-description-text">{getMoveExplanation(currentMove)}</p>
        <span className="step-progress-counter">
          Step {Math.min(currentMoveIndex + 1, solution.length)} of {solution.length}
        </span>
      </div>

      {/* Playback controls */}
      <div className="playback-controls-row">
        <button className="playback-btn" onClick={restartSolution} title="Restart from beginning">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>

        <button
          className="playback-btn"
          onClick={stepBackward}
          disabled={currentMoveIndex <= 0}
          title="Step back"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polygon points="19 20 9 12 19 4 19 20" />
            <line x1="5" y1="19" x2="5" y2="5" />
          </svg>
        </button>

        <button
          className="playback-btn play-pause-btn"
          onClick={isPlaying ? pauseSolution : playSolution}
          disabled={isCompleted}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          )}
        </button>

        <button
          className="playback-btn"
          onClick={stepForward}
          disabled={isCompleted}
          title="Step forward"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polygon points="5 4 15 12 5 20 5 4" />
            <line x1="19" y1="5" x2="19" y2="19" />
          </svg>
        </button>

        <button
          className="playback-btn hint-btn"
          onClick={stepForward}
          disabled={isCompleted}
          title="Hint: Show only next move"
        >
          💡 Hint
        </button>
      </div>

      {/* Speed slider */}
      <div className="speed-slider-row">
        <span className="speed-label">Speed:</span>
        <input
          type="range"
          min={0.25}
          max={4}
          step={0.25}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          className="speed-slider-input"
        />
        <span className="speed-val">{speed}x</span>
      </div>

      {/* Solution Move Chips List */}
      <div className="solution-chips-wrapper">
        <div className="solution-chips-header">
          <span>Solution Moves ({solution.length}):</span>
          <span className="chips-subhint">Tap any chip to jump</span>
        </div>
        <div className="solution-chips-list">
          {solution.map((m, idx) => {
            const isCurrent = idx === currentMoveIndex;
            const isDone = idx < currentMoveIndex;
            return (
              <button
                key={idx}
                className={`sol-chip ${isCurrent ? 'active-chip' : ''} ${isDone ? 'done-chip' : ''}`}
                onClick={() => jumpToStep(idx)}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      <button className="btn-back-scramble" onClick={() => setWorkflowStep(2)}>
        ← Back to Scramble / Solve
      </button>
    </div>
  );
}
