import { useCubeStore } from './store';

export function Navbar() {
  const currentTab = useCubeStore((s) => s.currentTab);
  const setCurrentTab = useCubeStore((s) => s.setCurrentTab);
  const cubeSize = useCubeStore((s) => s.cubeSize);
  const setCubeSize = useCubeStore((s) => s.setCubeSize);
  const controlMode = useCubeStore((s) => s.controlMode);
  const setControlMode = useCubeStore((s) => s.setControlMode);
  const setWorkflowStep = useCubeStore((s) => s.setWorkflowStep);

  return (
    <header className="top-nav">
      <div className="tab-group" role="tablist">
        <button
          className={`tab-btn ${currentTab === '3d' || currentTab === 'scramble' ? 'active' : ''}`}
          onClick={() => {
            setCurrentTab('3d');
            setWorkflowStep(2);
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
          3D cube
        </button>

        <button
          className={`tab-btn ${currentTab === 'roadmap' ? 'active' : ''}`}
          onClick={() => setCurrentTab('roadmap')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <polygon points="12 6 12 12 16 14" />
          </svg>
          Roadmap
        </button>
      </div>

      <div className="nav-controls">
        {/* Cube size selector */}
        <div className="segmented-control" title="Choose cube size">
          <button
            className={`seg-btn ${cubeSize === 3 ? 'active' : ''}`}
            onClick={() => setCubeSize(3)}
          >
            3x3
          </button>
          <button
            className={`seg-btn ${cubeSize === 2 ? 'active' : ''}`}
            onClick={() => setCubeSize(2)}
          >
            2x2
          </button>
        </div>

        {/* View-relative vs Standard move toggle */}
        <button
          className={`control-mode-btn ${controlMode === 'view-relative' ? 'active' : ''}`}
          onClick={() => setControlMode(controlMode === 'view-relative' ? 'standard' : 'view-relative')}
          title="Toggle Screen-Relative turning (moves turn the face currently facing your view)"
        >
          <span className="dot" />
          {controlMode === 'view-relative' ? 'View-Relative' : 'Standard Notation'}
        </button>
      </div>
    </header>
  );
}
