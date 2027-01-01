import { useState, useEffect } from 'react';
import { useCubeStore } from './store';
import { LESSONS_3X3, LESSONS_2X2 } from '../lessons';
import { applyAlgorithm, solvedState } from '../model';

export function RoadmapModal({ onClose }: { onClose: () => void }) {
  const cubeSize = useCubeStore((s) => s.cubeSize);
  const state = useCubeStore((s) => s.state);
  const renderer = useCubeStore((s) => s.renderer);

  const lessons = cubeSize === 3 ? LESSONS_3X3 : LESSONS_2X2;
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [isPracticing, setIsPracticing] = useState(false);
  const [practiceSuccess, setPracticeSuccess] = useState(false);

  const currentLesson = lessons[activeStepIdx];

  // Load progress
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`rubiks_lessons_${cubeSize}`);
      if (saved) setCompletedSteps(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, [cubeSize]);

  // Check completion during practice
  useEffect(() => {
    if (isPracticing && currentLesson.isComplete(state)) {
      setPracticeSuccess(true);
      const updated = { ...completedSteps, [currentLesson.id]: true };
      setCompletedSteps(updated);
      try {
        localStorage.setItem(`rubiks_lessons_${cubeSize}`, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
  }, [state, isPracticing, currentLesson, completedSteps, cubeSize]);

  const startPractice = () => {
    // Apply setup scramble to solved cube
    let practiceState = solvedState();
    const moves = currentLesson.setupScramble.split(' ');
    for (const m of moves) {
      practiceState = applyAlgorithm(practiceState, m);
    }
    useCubeStore.setState({
      state: practiceState,
      moveCount: 0,
      moveHistory: [],
    });
    renderer?.cube.setState(practiceState);
    setIsPracticing(true);
    setPracticeSuccess(false);
    onClose(); // Close modal so user can interact with 3D cube directly!
  };

  return (
    <div className="roadmap-modal-backdrop" onClick={onClose}>
      <div className="roadmap-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="roadmap-modal-header">
          <div>
            <h2 className="roadmap-main-title">{cubeSize}x{cubeSize} Roadmap & Lessons</h2>
            <p className="roadmap-subtitle">Master the cube in 3 beginner-friendly steps</p>
          </div>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        {/* 3 Step Tabs */}
        <div className="lesson-tabs-row">
          {lessons.map((lesson, idx) => {
            const isDone = completedSteps[lesson.id];
            const isActive = idx === activeStepIdx;
            return (
              <button
                key={lesson.id}
                className={`lesson-tab-btn ${isActive ? 'active' : ''} ${isDone ? 'completed' : ''}`}
                onClick={() => {
                  setActiveStepIdx(idx);
                  setIsPracticing(false);
                  setPracticeSuccess(false);
                }}
              >
                <span className="lesson-badge">{isDone ? '✓' : idx + 1}</span>
                <span className="lesson-tab-text">Step {idx + 1}</span>
              </button>
            );
          })}
        </div>

        {/* Active Lesson Content */}
        <div className="lesson-content-body">
          <div className="lesson-hero-info">
            <h3 className="lesson-step-heading">{currentLesson.title}</h3>
            <p className="lesson-step-sub">{currentLesson.subtitle}</p>
            <p className="lesson-explanation">{currentLesson.explanation}</p>
          </div>

          {/* Algorithms */}
          <div className="lesson-algorithms-section">
            <h4 className="algorithms-title">Algorithms & Moves:</h4>
            {currentLesson.algorithms.map((alg, i) => (
              <div key={i} className="algorithm-card">
                <div className="alg-header">
                  <span className="alg-name">{alg.name}</span>
                  <span className="alg-formula">{alg.alg}</span>
                </div>
                <p className="alg-explanation">{alg.explanation}</p>
              </div>
            ))}
          </div>

          {/* Practice Action */}
          <div className="lesson-practice-footer">
            {practiceSuccess && (
              <div style={{ color: '#4ade80', fontWeight: 'bold', fontSize: '0.95rem' }}>
                🎉 Awesome! You completed this stage!
              </div>
            )}
            <button className="btn-try-yourself" onClick={startPractice}>
              🎮 Try it yourself (Set up practice case)
            </button>
            <span className="lesson-hint-text">💡 Hint: {currentLesson.hint}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
