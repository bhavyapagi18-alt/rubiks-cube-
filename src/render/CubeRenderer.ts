import {
  AmbientLight, CanvasTexture, Color, DirectionalLight, Mesh, MeshBasicMaterial, PerspectiveCamera,
  PlaneGeometry, Scene, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CubeState, Move, Face } from '../model/types';
import { CubeScene } from './CubeScene';
import { DragHandler } from '../input/dragHandler';
import { mapMoveToCameraView, computeViewFacing, type ViewFacing } from '../input/viewOrientation';

function makeBlobTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.75)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.4)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

export interface CubeRendererOptions {
  background?: number;
  size?: 2 | 3;
  onMove?: (move: Move) => void;
  onStickerClick?: (stickerIndex: number, face: Face) => void;
  isPaintMode?: () => boolean;
}

export class CubeRenderer {
  readonly cube: CubeScene;
  readonly controls: OrbitControls;
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 100);
  readonly dragHandler: DragHandler;

  private readonly scene = new Scene();
  private readonly gl: WebGLRenderer;
  private readonly floor: Mesh;
  private readonly observer: ResizeObserver;
  private lastTime = 0;

  constructor(
    private readonly container: HTMLElement,
    initial: CubeState,
    options: CubeRendererOptions = {},
  ) {
    this.scene.background = new Color(options.background ?? 0x0f1115);
    this.camera.position.set(5.6, 4.6, 7.4);

    this.gl = new WebGLRenderer({ antialias: true });
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.gl.domElement.style.touchAction = 'none';
    this.gl.domElement.style.display = 'block';
    container.appendChild(this.gl.domElement);

    this.scene.add(new AmbientLight(0xffffff, 1.7));
    const key = new DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 9, 6);
    this.scene.add(key);
    const fill = new DirectionalLight(0x8899ff, 0.7);
    fill.position.set(-6, 3, -4);
    this.scene.add(fill);

    this.cube = new CubeScene(initial, undefined, options.size ?? 3);
    this.scene.add(this.cube.root);

    this.floor = new Mesh(
      new PlaneGeometry(7.5, 7.5),
      new MeshBasicMaterial({ map: makeBlobTexture(), transparent: true, depthWrite: false }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -1.9;
    this.scene.add(this.floor);

    this.controls = new OrbitControls(this.camera, this.gl.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 20;
    this.controls.rotateSpeed = 0.9;

    this.dragHandler = new DragHandler({
      domElement: this.gl.domElement,
      camera: this.camera,
      scene: this.cube,
      getCubeSize: () => this.cube.getCubeSize(),
      onMove: (m) => options.onMove?.(m),
      onStickerClick: (idx, face) => options.onStickerClick?.(idx, face),
      isPaintMode: () => options.isPaintMode?.() ?? false,
      setControlsEnabled: (enabled) => {
        this.controls.enabled = enabled;
      },
    });

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    this.resize();

    this.gl.setAnimationLoop((time: number) => {
      const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.1) : 0;
      this.lastTime = time;
      this.cube.step(dt);
      this.controls.update();
      this.gl.render(this.scene, this.camera);
    });
  }

  setSize(size: 2 | 3): void {
    this.cube.setSize(size);
  }

  showMoveIndicator(move: Move | null): void {
    this.cube.showMoveIndicator(move);
  }

  mapViewMove(move: Move): Move {
    return mapMoveToCameraView(move, this.camera);
  }

  getViewFacing(): ViewFacing {
    return computeViewFacing(this.camera);
  }

  private resize(): void {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.gl.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 46 : 34;
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.gl.setAnimationLoop(null);
    this.observer.disconnect();
    this.dragHandler.dispose();
    this.controls.dispose();
    this.cube.dispose();
    this.floor.geometry.dispose();
    const m = this.floor.material as MeshBasicMaterial;
    m.map?.dispose();
    m.dispose();
    this.gl.dispose();
    this.gl.domElement.remove();
  }
}
