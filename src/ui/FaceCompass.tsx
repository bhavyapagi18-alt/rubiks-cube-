import { useState, useEffect } from 'react';
import { useCubeStore } from './store';
import { DEFAULT_COLOR_NAMES, type Face } from '../model';

export function FaceCompass() {
  const renderer = useCubeStore((s) => s.renderer);
  const controlMode = useCubeStore((s) => s.controlMode);

  const [facing, setFacing] = useState<{
    front: Face;
    back: Face;
    right: Face;
    left: Face;
    up: Face;
    down: Face;
  }>({
    front: 'F',
    back: 'B',
    right: 'R',
    left: 'L',
    up: 'U',
    down: 'D',
  });

  useEffect(() => {
    let animId: number;
    const update = () => {
      if (renderer) {
        setFacing(renderer.getViewFacing());
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [renderer]);

  const getColorHex = (face: Face): string => {
    switch (face) {
      case 'U': return '#ffffff';
      case 'D': return '#eab308';
      case 'R': return '#dc2626';
      case 'L': return '#ea580c';
      case 'F': return '#16a34a';
      case 'B': return '#2563eb';
    }
  };

  return (
    <div className="face-compass-container" title="Current 3D Camera Orientation">
      <div className="compass-header">
        <span className="compass-title">Front View:</span>
        <span className="compass-face-badge" style={{ borderColor: getColorHex(facing.front) }}>
          <span className="dot" style={{ backgroundColor: getColorHex(facing.front) }} />
          <strong>{facing.front}</strong> ({DEFAULT_COLOR_NAMES[facing.front]})
        </span>
      </div>

      {controlMode === 'view-relative' && (
        <span className="compass-mode-active">
          ⚡ Screen-Relative moves active (F turns {DEFAULT_COLOR_NAMES[facing.front]})
        </span>
      )}
    </div>
  );
}
