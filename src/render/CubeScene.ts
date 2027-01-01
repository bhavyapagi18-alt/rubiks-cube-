import {
  Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, Quaternion, Shape, ShapeGeometry, Vector3,
  ConeGeometry, TorusGeometry,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toFacelets } from '../model/facelets';
import { toFacelets24 } from '../model/validate';
import { FACES } from '../model/constants';
import type { CubeState, Face, Move } from '../model/types';
import { BODY_COLOR, DEFAULT_SCHEME, type Scheme } from './colors';
import {
  CUBIE_POSITIONS_3X3, CUBIE_POSITIONS_2X2,
  FACELET_LAYOUT_3X3, FACELET_LAYOUT_2X2,
  inLayer, posKey, turnOf, type Turn, type Vec3,
} from './layout';

const CUBIE_SIZE_3X3 = 0.97;
const CUBIE_SIZE_2X2 = 1.26;
const STICKER_LIFT = 0.004;

const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function roundedSquare(size: number, radius: number): Shape {
  const h = size / 2;
  const s = new Shape();
  s.moveTo(-h + radius, -h);
  s.lineTo(h - radius, -h);
  s.quadraticCurveTo(h, -h, h, -h + radius);
  s.lineTo(h, h - radius);
  s.quadraticCurveTo(h, h, h - radius, h);
  s.lineTo(-h + radius, h);
  s.quadraticCurveTo(-h, h, -h, h - radius);
  s.lineTo(-h, -h + radius);
  s.quadraticCurveTo(-h, -h, -h + radius, -h);
  return s;
}

interface QueuedMove {
  move: Move;
  after: string;
}

interface ActiveMove extends QueuedMove {
  turn: Turn;
  members: Group[];
  elapsed: number;
  duration: number;
}

export class CubeScene {
  readonly root = new Group();

  speed = 1;
  baseDuration = 0.28;
  autoBoost = true;

  onMoveStart?: (move: Move) => void;
  onMoveEnd?: (move: Move) => void;
  onIdle?: () => void;
  onBeforeSnap?: (move: Move) => void;

  private size: 2 | 3 = 3;
  private readonly cubies = new Map<string, Group>();
  private readonly stickers: Mesh[] = [];
  private readonly stickerToIdx = new Map<Mesh, number>();
  private readonly pivot = new Group();
  private readonly arrowGroup = new Group();
  private readonly materials: Record<Face, MeshStandardMaterial>;
  private readonly unpaintedMaterial = new MeshStandardMaterial({ color: 0x2a2e39, roughness: 0.6, metalness: 0 });
  private readonly highlightMaterial = new MeshStandardMaterial({ color: 0xff3b30, roughness: 0.2, emissive: 0xaa1111, emissiveIntensity: 0.6 });
  private readonly bodyMaterial = new MeshStandardMaterial({ color: BODY_COLOR, roughness: 0.55, metalness: 0.05 });
  private bodyGeometry: BufferGeometry = new RoundedBoxGeometry(CUBIE_SIZE_3X3, CUBIE_SIZE_3X3, CUBIE_SIZE_3X3, 3, 0.09);
  private stickerGeometry: BufferGeometry = new ShapeGeometry(roundedSquare(0.8, 0.13), 6);
  private readonly queue: QueuedMove[] = [];
  private active: ActiveMove | null = null;
  private facelets = '';
  private currentState: CubeState;

  constructor(initial: CubeState, scheme: Scheme = DEFAULT_SCHEME, size: 2 | 3 = 3) {
    this.currentState = initial;
    this.size = size;

    this.materials = {} as Record<Face, MeshStandardMaterial>;
    for (const f of FACES) {
      this.materials[f] = new MeshStandardMaterial({ color: scheme[f], roughness: 0.35, metalness: 0 });
    }

    this.root.add(this.pivot);
    this.root.add(this.arrowGroup);

    this.buildMeshes();
    this.setState(initial);
  }

  getCubeSize(): 2 | 3 {
    return this.size;
  }

  setSize(size: 2 | 3): void {
    if (this.size === size) return;
    this.size = size;
    this.buildMeshes();
    this.setState(this.currentState);
  }

  private buildMeshes(): void {
    // Clear old cubies
    for (const g of this.cubies.values()) {
      this.root.remove(g);
    }
    this.cubies.clear();
    this.stickers.length = 0;
    this.stickerToIdx.clear();

    const cubieSize = this.size === 3 ? CUBIE_SIZE_3X3 : CUBIE_SIZE_2X2;
    const stickerSize = this.size === 3 ? 0.8 : 1.08;
    const half = cubieSize / 2;

    this.bodyGeometry.dispose();
    this.stickerGeometry.dispose();
    this.bodyGeometry = new RoundedBoxGeometry(
      cubieSize,
      cubieSize,
      cubieSize,
      this.size === 3 ? 3 : 4,
      this.size === 3 ? 0.09 : 0.14,
    );
    this.stickerGeometry = new ShapeGeometry(
      roundedSquare(stickerSize, this.size === 3 ? 0.13 : 0.18),
      6,
    );

    const positions = this.size === 3 ? CUBIE_POSITIONS_3X3 : CUBIE_POSITIONS_2X2;
    const layout = this.size === 3 ? FACELET_LAYOUT_3X3 : FACELET_LAYOUT_2X2;

    for (const pos of positions) {
      const g = new Group();
      const body = new Mesh(this.bodyGeometry, this.bodyMaterial);
      body.castShadow = true;
      g.add(body);
      this.cubies.set(posKey(pos), g);
      this.root.add(g);
    }

    layout.forEach((slot, i) => {
      const mesh = new Mesh(this.stickerGeometry, this.materials.U);
      const n = new Vector3(...slot.normal);
      mesh.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), n);
      mesh.position.copy(n).multiplyScalar(half + STICKER_LIFT);
      const parentCubie = this.cubies.get(posKey(slot.pos));
      if (parentCubie) {
        parentCubie.add(mesh);
        this.stickers[i] = mesh;
        this.stickerToIdx.set(mesh, i);
      }
    });
  }

  getStickerIndex(mesh: Mesh): number {
    return this.stickerToIdx.get(mesh) ?? -1;
  }

  get busy(): boolean {
    return this.active !== null || this.queue.length > 0;
  }

  get pending(): number {
    return this.queue.length + (this.active ? 1 : 0);
  }

  setState(state: CubeState): void {
    this.currentState = state;
    this.queue.length = 0;
    this.active = null;
    this.facelets = this.size === 3 ? toFacelets(state) : toFacelets24(state);
    this.snapAll();
    this.applyColors(this.facelets);
  }

  setFaceletsDirect(facelets: string): void {
    this.facelets = facelets;
    this.applyColors(facelets);
  }

  enqueue(move: Move, after: CubeState): void {
    const afterFacelets = this.size === 3 ? toFacelets(after) : toFacelets24(after);
    this.queue.push({ move, after: afterFacelets });
  }

  step(dt: number): void {
    let remaining = dt;
    for (let guard = 0; guard < 1000; guard++) {
      if (!this.active) {
        if (!this.queue.length) return;
        this.start(this.queue.shift()!);
      }
      const a = this.active!;
      const left = a.duration - a.elapsed;
      if (remaining < left) {
        a.elapsed += remaining;
        this.pose(a);
        return;
      }
      remaining -= left;
      a.elapsed = a.duration;
      this.finish(a);
      if (!this.queue.length) {
        this.onIdle?.();
        return;
      }
    }
  }

  showMoveIndicator(move: Move | null): void {
    // Clear old indicator
    while (this.arrowGroup.children.length > 0) {
      const obj = this.arrowGroup.children.pop()!;
      if (obj instanceof Mesh) {
        obj.geometry.dispose();
      }
    }

    if (!move) return;

    const base = move[0] as Face;
    if (!FACES.includes(base)) return;

    const isPrime = move.endsWith("'");
    const isDouble = move.endsWith('2');

    // Create a 3D circular arc with arrowhead on the face
    const dist = this.size === 3 ? 1.6 : 1.45;
    const arcRadius = this.size === 3 ? 0.85 : 0.65;
    const tubeRadius = 0.055;

    // Torus arc
    const arcLength = isDouble ? Math.PI * 1.4 : Math.PI * 0.9;
    const torusGeom = new TorusGeometry(arcRadius, tubeRadius, 8, 32, arcLength);
    const arrowMat = new MeshBasicMaterial({ color: 0x3b82f6, depthTest: false, transparent: true, opacity: 0.9 });
    const arrowMesh = new Mesh(torusGeom, arrowMat);
    arrowMesh.renderOrder = 999;

    // Cone head
    const headGeom = new ConeGeometry(0.14, 0.35, 12);
    const headMesh = new Mesh(headGeom, arrowMat);
    headMesh.renderOrder = 999;

    const endAngle = isPrime ? -arcLength : arcLength;
    headMesh.position.set(arcRadius * Math.cos(endAngle), arcRadius * Math.sin(endAngle), 0);
    headMesh.rotation.z = endAngle + (isPrime ? -Math.PI / 2 : Math.PI / 2);

    const faceGroup = new Group();
    faceGroup.add(arrowMesh);
    faceGroup.add(headMesh);

    // Orient faceGroup towards the face normal
    const normal = new Vector3(
      base === 'R' ? 1 : base === 'L' ? -1 : 0,
      base === 'U' ? 1 : base === 'D' ? -1 : 0,
      base === 'F' ? 1 : base === 'B' ? -1 : 0,
    );
    faceGroup.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), normal);
    faceGroup.position.copy(normal).multiplyScalar(dist);

    if (isPrime) {
      faceGroup.scale.x = -1; // reverse arc
    }

    this.arrowGroup.add(faceGroup);
  }

  debugStickerMap(): Map<string, string> {
    const out = new Map<string, string>();
    const p = new Vector3();
    const n = new Vector3();
    const q = new Quaternion();
    this.root.updateMatrixWorld(true);
    this.stickers.forEach((mesh) => {
      mesh.getWorldPosition(p);
      mesh.getWorldQuaternion(q);
      n.set(0, 0, 1).applyQuaternion(q);
      const r = (v: number) => (Math.round(v * 100) / 100 + 0).toFixed(2);
      const letter = FACES.find((f) => this.materials[f] === mesh.material)!;
      out.set(`${r(p.x)},${r(p.y)},${r(p.z)}|${r(n.x)},${r(n.y)},${r(n.z)}`, letter);
    });
    return out;
  }

  debugMaxDrift(): number {
    let worst = 0;
    for (const [key, g] of this.cubies) {
      const home = key.split(',').map(Number) as unknown as Vec3;
      worst = Math.max(
        worst,
        Math.abs(g.position.x - home[0]),
        Math.abs(g.position.y - home[1]),
        Math.abs(g.position.z - home[2]),
        Math.abs(g.quaternion.x), Math.abs(g.quaternion.y), Math.abs(g.quaternion.z),
        Math.abs(g.quaternion.w - 1),
        Math.abs(g.scale.x - 1), Math.abs(g.scale.y - 1), Math.abs(g.scale.z - 1),
      );
    }
    return worst;
  }

  dispose(): void {
    this.bodyGeometry.dispose();
    this.stickerGeometry.dispose();
    this.bodyMaterial.dispose();
    this.unpaintedMaterial.dispose();
    this.highlightMaterial.dispose();
    Object.values(this.materials).forEach((m) => m.dispose());
  }

  private start(q: QueuedMove): void {
    const turn = turnOf(q.move);
    const members: Group[] = [];
    for (const [key, g] of this.cubies) {
      if (inLayer(turn.base, key.split(',').map(Number) as unknown as Vec3, this.size)) members.push(g);
    }
    this.pivot.quaternion.identity();
    for (const g of members) this.pivot.attach(g);
    const boost = this.autoBoost ? 1 + 0.5 * Math.max(0, this.queue.length) : 1;
    const duration = Math.max(0.04, this.baseDuration / Math.max(0.05, this.speed) / boost);
    this.active = { ...q, turn, members, elapsed: 0, duration };
    this.onMoveStart?.(q.move);
  }

  private pose(a: ActiveMove): void {
    const p = Math.min(1, a.elapsed / a.duration);
    const axis = new Vector3(...a.turn.axis);
    this.pivot.quaternion.setFromAxisAngle(axis, a.turn.angle * easeInOutCubic(p));
  }

  private finish(a: ActiveMove): void {
    this.pivot.quaternion.setFromAxisAngle(new Vector3(...a.turn.axis), a.turn.angle);
    this.onBeforeSnap?.(a.move);
    for (const g of a.members) this.root.add(g);
    this.pivot.quaternion.identity();
    this.facelets = a.after;
    this.snapAll();
    this.applyColors(this.facelets);
    this.active = null;
    this.onMoveEnd?.(a.move);
  }

  private snapAll(): void {
    for (const [key, g] of this.cubies) {
      const [x, y, z] = key.split(',').map(Number);
      g.position.set(x, y, z);
      g.quaternion.identity();
      g.scale.set(1, 1, 1);
      g.updateMatrix();
    }
    this.pivot.position.set(0, 0, 0);
    this.pivot.quaternion.identity();
  }

  private applyColors(facelets: string): void {
    const count = this.size === 3 ? 54 : 24;
    for (let i = 0; i < count; i++) {
      const char = facelets[i];
      if (this.stickers[i]) {
        if (char && FACES.includes(char as Face)) {
          this.stickers[i].material = this.materials[char as Face];
        } else {
          this.stickers[i].material = this.unpaintedMaterial;
        }
      }
    }
  }
}
