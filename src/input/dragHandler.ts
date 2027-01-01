import { Raycaster, Vector2, Vector3, type Camera, Mesh } from 'three';
import type { Face } from '../model/constants';
import type { Move } from '../model/types';
import type { CubeScene } from '../render/CubeScene';

export interface DragHandlerOptions {
  domElement: HTMLElement;
  camera: Camera;
  scene: CubeScene;
  getCubeSize: () => 2 | 3;
  onMove: (move: Move) => void;
  onStickerClick?: (stickerIndex: number, face: Face) => void;
  isPaintMode?: () => boolean;
  setControlsEnabled: (enabled: boolean) => void;
}

export class DragHandler {
  private readonly raycaster = new Raycaster();
  private readonly pointer = new Vector2();
  private startPointer = new Vector2();
  private startClient = new Vector2();
  private isPointerDown = false;
  private hitStickerIndex = -1;
  private hitFace: Face | null = null;
  private hitCubiePos = new Vector3();
  private hitNormalWorld = new Vector3();
  private hasTurned = false;

  constructor(private readonly options: DragHandlerOptions) {
    this.bindEvents();
  }

  private bindEvents(): void {
    const el = this.options.domElement;
    el.addEventListener('pointerdown', this.onPointerDown, { passive: false });
    window.addEventListener('pointermove', this.onPointerMove, { passive: false });
    window.addEventListener('pointerup', this.onPointerUp, { passive: false });
    window.addEventListener('pointercancel', this.onPointerUp, { passive: false });
  }

  dispose(): void {
    const el = this.options.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }

  private updatePointer(e: PointerEvent): void {
    const rect = this.options.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    // Only handle primary button / touches
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    this.updatePointer(e);
    this.startPointer.copy(this.pointer);
    this.startClient.set(e.clientX, e.clientY);
    this.hasTurned = false;

    this.raycaster.setFromCamera(this.pointer, this.options.camera);
    const intersects = this.raycaster.intersectObjects(this.options.scene.root.children, true);

    const hit = intersects.find((i) => i.object instanceof Mesh && (i.object.parent !== this.options.scene.root));

    if (hit && hit.face) {
      this.isPointerDown = true;
      const normalWorld = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      this.hitNormalWorld.copy(normalWorld);

      // Determine face from normal
      this.hitFace = this.normalToFace(normalWorld);

      // Find cubie center
      if (hit.object.parent) {
        this.hitCubiePos.copy(hit.object.parent.position);
      }

      // Find sticker index
      const stickerIdx = this.options.scene.getStickerIndex?.(hit.object as Mesh) ?? -1;
      this.hitStickerIndex = stickerIdx;

      // In paint mode, don't drag faces, let click paint
      if (!this.options.isPaintMode?.()) {
        this.options.setControlsEnabled(false);
      }
    } else {
      this.isPointerDown = false;
      this.hitFace = null;
      this.hitStickerIndex = -1;
      this.options.setControlsEnabled(true);
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isPointerDown || !this.hitFace || this.hasTurned) return;
    if (this.options.isPaintMode?.()) return;

    const dx = e.clientX - this.startClient.x;
    const dy = e.clientY - this.startClient.y;
    const distSq = dx * dx + dy * dy;

    // Minimum drag threshold: 16px
    if (distSq < 256) return;

    const move = this.computeDragMove(dx, dy);
    if (move) {
      this.hasTurned = true;
      this.options.onMove(move);
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.isPointerDown) {
      const dx = e.clientX - this.startClient.x;
      const dy = e.clientY - this.startClient.y;
      const distSq = dx * dx + dy * dy;

      // If clicked without substantial dragging
      if (distSq < 36 && this.hitFace && this.hitStickerIndex !== -1) {
        this.options.onStickerClick?.(this.hitStickerIndex, this.hitFace);
      }
    }

    this.isPointerDown = false;
    this.hitFace = null;
    this.hitStickerIndex = -1;
    this.options.setControlsEnabled(true);
  };

  private normalToFace(n: Vector3): Face {
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);

    if (ay >= ax && ay >= az) return n.y > 0 ? 'U' : 'D';
    if (ax >= ay && ax >= az) return n.x > 0 ? 'R' : 'L';
    return n.z > 0 ? 'F' : 'B';
  }

  private computeDragMove(dx: number, dy: number): Move | null {
    if (!this.hitFace) return null;

    const face = this.hitFace;
    const pos = this.hitCubiePos;
    const size = this.options.getCubeSize();
    const threshold = size === 3 ? 0.35 : 0;

    // Project screen drag into 3D camera plane
    const cam = this.options.camera;
    const camRight = new Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const camUp = new Vector3(0, 1, 0).applyQuaternion(cam.quaternion);

    const screenDragWorld = new Vector3()
      .addScaledVector(camRight, dx)
      .addScaledVector(camUp, -dy)
      .normalize();

    // Map screen drag direction to face local axes
    switch (face) {
      case 'F': { // Normal +Z: tangents are X (horizontal) and Y (vertical)
        const dotX = screenDragWorld.dot(new Vector3(1, 0, 0));
        const dotY = screenDragWorld.dot(new Vector3(0, 1, 0));
        if (Math.abs(dotX) > Math.abs(dotY)) {
          // Horizontal drag: turns layer by Y coordinate
          const layer = pos.y > threshold ? 'U' : pos.y < -threshold ? 'D' : 'E';
          if (layer === 'U') return dotX > 0 ? "U'" : 'U';
          if (layer === 'D') return dotX > 0 ? 'D' : "D'";
        } else {
          // Vertical drag: turns layer by X coordinate
          const layer = pos.x > threshold ? 'R' : pos.x < -threshold ? 'L' : 'M';
          if (layer === 'R') return dotY > 0 ? "R'" : 'R';
          if (layer === 'L') return dotY > 0 ? 'L' : "L'";
        }
        break;
      }
      case 'B': { // Normal -Z
        const dotX = screenDragWorld.dot(new Vector3(1, 0, 0));
        const dotY = screenDragWorld.dot(new Vector3(0, 1, 0));
        if (Math.abs(dotX) > Math.abs(dotY)) {
          const layer = pos.y > threshold ? 'U' : pos.y < -threshold ? 'D' : 'E';
          if (layer === 'U') return dotX > 0 ? 'U' : "U'";
          if (layer === 'D') return dotX > 0 ? "D'" : 'D';
        } else {
          const layer = pos.x > threshold ? 'R' : pos.x < -threshold ? 'L' : 'M';
          if (layer === 'R') return dotY > 0 ? 'R' : "R'";
          if (layer === 'L') return dotY > 0 ? "L'" : 'L';
        }
        break;
      }
      case 'R': { // Normal +X: tangents are Z (horizontal) and Y (vertical)
        const dotZ = screenDragWorld.dot(new Vector3(0, 0, 1));
        const dotY = screenDragWorld.dot(new Vector3(0, 1, 0));
        if (Math.abs(dotZ) > Math.abs(dotY)) {
          const layer = pos.y > threshold ? 'U' : pos.y < -threshold ? 'D' : 'E';
          if (layer === 'U') return dotZ > 0 ? "U'" : 'U';
          if (layer === 'D') return dotZ > 0 ? 'D' : "D'";
        } else {
          const layer = pos.z > threshold ? 'F' : pos.z < -threshold ? 'B' : 'S';
          if (layer === 'F') return dotY > 0 ? 'F' : "F'";
          if (layer === 'B') return dotY > 0 ? "B'" : 'B';
        }
        break;
      }
      case 'L': { // Normal -X
        const dotZ = screenDragWorld.dot(new Vector3(0, 0, 1));
        const dotY = screenDragWorld.dot(new Vector3(0, 1, 0));
        if (Math.abs(dotZ) > Math.abs(dotY)) {
          const layer = pos.y > threshold ? 'U' : pos.y < -threshold ? 'D' : 'E';
          if (layer === 'U') return dotZ > 0 ? 'U' : "U'";
          if (layer === 'D') return dotZ > 0 ? "D'" : 'D';
        } else {
          const layer = pos.z > threshold ? 'F' : pos.z < -threshold ? 'B' : 'S';
          if (layer === 'F') return dotY > 0 ? "F'" : 'F';
          if (layer === 'B') return dotY > 0 ? 'B' : "B'";
        }
        break;
      }
      case 'U': { // Normal +Y: tangents are X and Z
        const dotX = screenDragWorld.dot(new Vector3(1, 0, 0));
        const dotZ = screenDragWorld.dot(new Vector3(0, 0, 1));
        if (Math.abs(dotX) > Math.abs(dotZ)) {
          const layer = pos.z > threshold ? 'F' : pos.z < -threshold ? 'B' : 'S';
          if (layer === 'F') return dotX > 0 ? 'F' : "F'";
          if (layer === 'B') return dotX > 0 ? "B'" : 'B';
        } else {
          const layer = pos.x > threshold ? 'R' : pos.x < -threshold ? 'L' : 'M';
          if (layer === 'R') return dotZ > 0 ? 'R' : "R'";
          if (layer === 'L') return dotZ > 0 ? "L'" : 'L';
        }
        break;
      }
      case 'D': { // Normal -Y
        const dotX = screenDragWorld.dot(new Vector3(1, 0, 0));
        const dotZ = screenDragWorld.dot(new Vector3(0, 0, 1));
        if (Math.abs(dotX) > Math.abs(dotZ)) {
          const layer = pos.z > threshold ? 'F' : pos.z < -threshold ? 'B' : 'S';
          if (layer === 'F') return dotX > 0 ? "F'" : 'F';
          if (layer === 'B') return dotX > 0 ? 'B' : "B'";
        } else {
          const layer = pos.x > threshold ? 'R' : pos.x < -threshold ? 'L' : 'M';
          if (layer === 'R') return dotZ > 0 ? "R'" : 'R';
          if (layer === 'L') return dotZ > 0 ? 'L' : "L'";
        }
        break;
      }
    }

    return null;
  }
}
