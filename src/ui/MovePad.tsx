import type { Move } from '../model';
import { useCubeStore } from './store';

const FACE_BUTTONS: Move[] = ['U', "U'", 'D', "D'", 'L', "L'", 'R', "R'", 'F', "F'", 'B', "B'"];

export function MovePad() {
  const play = useCubeStore((s) => s.play);
  const scramble = useCubeStore((s) => s.scramble);
  const reset = useCubeStore((s) => s.reset);
  const speed = useCubeStore((s) => s.speed);
  const setSpeed = useCubeStore((s) => s.setSpeed);
  const moveCount = useCubeStore((s) => s.moveCount);

  return (
    <section className="panel">
      <div className="row">
        <button onClick={() => scramble(25)}>Scramble</button>
        <button onClick={reset}>Reset</button>
        <span className="muted">Moves: {moveCount}</span>
        <label className="speed">
          Speed
          <input
            type="range" min={0.25} max={4} step={0.25} value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
          <span className="muted">{speed}x</span>
        </label>
      </div>
      <div className="pad">
        {FACE_BUTTONS.map((m) => (
          <button key={m} className="move" onClick={() => play(m)} aria-label={`Move ${m}`}>
            {m}
          </button>
        ))}
      </div>
    </section>
  );
}
