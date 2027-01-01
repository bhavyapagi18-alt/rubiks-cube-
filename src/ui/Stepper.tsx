import { useCubeStore } from './store';

export function Stepper() {
  const workflowStep = useCubeStore((s) => s.workflowStep);
  const setWorkflowStep = useCubeStore((s) => s.setWorkflowStep);
  const solution = useCubeStore((s) => s.solution);

  return (
    <div className="stepper-container">
      <div
        className={`step-item ${workflowStep === 2 || workflowStep === 1 ? 'active' : ''}`}
        onClick={() => setWorkflowStep(2)}
      >
        <span className="step-badge">1</span>
        <span className="step-title">Solve</span>
      </div>

      <div className="step-connector" />

      <div
        className={`step-item ${workflowStep === 3 ? 'active' : ''} ${solution.length === 0 ? 'disabled' : ''}`}
        onClick={() => {
          if (solution.length > 0) setWorkflowStep(3);
        }}
      >
        <span className="step-badge">2</span>
        <span className="step-title">Follow</span>
      </div>
    </div>
  );
}
