import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { computeViewFacing, mapMoveToCameraView } from '../src/input/viewOrientation';

describe('view-relative orientation', () => {
  it('detects Front face when camera is positioned along +Z axis', () => {
    const camera = new PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 8);
    camera.lookAt(new Vector3(0, 0, 0));
    camera.updateMatrixWorld();

    const facing = computeViewFacing(camera);
    expect(facing.front).toBe('F');
    expect(facing.back).toBe('B');

    // Move 'F' maps to 'F'
    expect(mapMoveToCameraView('F', camera)).toBe('F');
  });

  it('detects Right face as front when camera is along +X axis', () => {
    const camera = new PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(8, 0, 0);
    camera.lookAt(new Vector3(0, 0, 0));
    camera.updateMatrixWorld();

    const facing = computeViewFacing(camera);
    expect(facing.front).toBe('R');
    expect(facing.back).toBe('L');

    // Move 'F' (turn facing user) maps to 'R'
    expect(mapMoveToCameraView('F', camera)).toBe('R');
    expect(mapMoveToCameraView("F'", camera)).toBe("R'");
  });
});
