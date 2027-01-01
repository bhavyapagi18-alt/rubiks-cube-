import { useEffect, useRef } from 'react';
import { CubeRenderer } from '../render';
import { useCubeStore } from './store';
import { setupKeyboardListener } from '../input/keyboard';
import { FaceCompass } from './FaceCompass';
import { RingGraphProjection } from './RingGraphProjection';
import type { Face } from '../model';

export function CubeView() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cubeSize = useCubeStore((s) => s.cubeSize);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const renderer = new CubeRenderer(el, useCubeStore.getState().state, {
      size: cubeSize,
      onMove: (move) => {
        useCubeStore.getState().play(move);
      },
      onStickerClick: () => {},
      isPaintMode: () => false,
    });

    useCubeStore.getState().setRenderer(renderer);

    // Keyboard controls
    const cleanupKeyboard = setupKeyboardListener({
      onMove: (m) => useCubeStore.getState().play(m),
      onUndo: () => useCubeStore.getState().undo(),
      onColorSelect: (num) => {
        const faces: Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];
        if (num >= 1 && num <= 6) {
          useCubeStore.getState().setSelectedColor(faces[num - 1]);
        }
      },
      isViewRelative: () => useCubeStore.getState().controlMode === 'view-relative',
      mapViewMove: (m) => renderer.mapViewMove(m),
    });

    return () => {
      cleanupKeyboard();
      useCubeStore.getState().setRenderer(null);
      renderer.dispose();
    };
  }, [cubeSize]);

  return (
    <div className="cube-viewport-container">
      <RingGraphProjection />
      <div className="cube-3d-wrapper">
        <div
          ref={containerRef}
          className="webgl-canvas-wrapper"
          aria-label="3D cube: drag to orbit or drag stickers to turn"
        />
        <FaceCompass />
      </div>
    </div>
  );
}
