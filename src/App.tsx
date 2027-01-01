import { Navbar } from './ui/Navbar';
import { Stepper } from './ui/Stepper';
import { CubeView } from './ui/CubeView';
import { ScramblePanel } from './ui/ScramblePanel';
import { FollowPanel } from './ui/FollowPanel';
import { RoadmapModal } from './ui/RoadmapModal';
import { useCubeStore } from './ui/store';

export default function App() {
  const currentTab = useCubeStore((s) => s.currentTab);
  const setCurrentTab = useCubeStore((s) => s.setCurrentTab);
  const workflowStep = useCubeStore((s) => s.workflowStep);

  return (
    <div className="rubiks-app">
      <Navbar />

      <main className="main-layout">
        {/* Left / Center Viewport */}
        <section className="stage-section">
          <CubeView />
        </section>

        {/* Right Sidebar Panel */}
        <aside className="sidebar-section">
          <Stepper />

          {workflowStep === 3 ? (
            <FollowPanel />
          ) : (
            <ScramblePanel />
          )}
        </aside>
      </main>

      {/* Roadmap / Lessons Modal */}
      {currentTab === 'roadmap' && (
        <RoadmapModal onClose={() => setCurrentTab('3d')} />
      )}
    </div>
  );
}
