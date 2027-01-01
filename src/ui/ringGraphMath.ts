import type { Face, Move } from '../model/types';

export interface GraphNodeData {
  id: number;
  cx: number;
  cy: number;
  faceName: Face;
  stickerIndex: number;
  faceletOffset: number; // 0..8 for 3x3, 0..3 for 2x2
  u_idx: number;
  r_idx: number;
  f_idx: number;
}

export interface GraphCircleData {
  cx: number;
  cy: number;
  r: number;
  face: 'U' | 'F' | 'R';
  radiusIndex: number; // 0..2 for 3x3, 0..1 for 2x2
}

export const GRAPH_CENTER = { x: 200, y: 200 };
export const GRAPH_RADII_3X3 = [120, 145, 170] as const;
export const GRAPH_RADII_2X2 = [120, 170] as const;

export const FACE_COLORS: Record<string, string> = {
  U: '#ffffff', // White
  R: '#ef4444', // Red
  F: '#22c55e', // Green
  D: '#facc15', // Yellow
  L: '#f97316', // Orange
  B: '#3b82f6', // Blue
};

const center_dist = 90;
export const GRAPH_CENTERS: Record<'U' | 'F' | 'R', { x: number; y: number }> = {
  U: { x: GRAPH_CENTER.x, y: GRAPH_CENTER.y - center_dist },
  F: {
    x: GRAPH_CENTER.x + center_dist * Math.cos((150 * Math.PI) / 180),
    y: GRAPH_CENTER.y + center_dist * Math.sin((150 * Math.PI) / 180),
  },
  R: {
    x: GRAPH_CENTER.x + center_dist * Math.cos((30 * Math.PI) / 180),
    y: GRAPH_CENTER.y + center_dist * Math.sin((30 * Math.PI) / 180),
  },
};

const distSq = (p1: { x: number; y: number }, p2: { x: number; y: number }) =>
  (p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2;

const getCircleIntersections = (
  p1: { x: number; y: number },
  r1: number,
  p2: { x: number; y: number },
  r2: number
): { x: number; y: number }[] => {
  const d_sq = distSq(p1, p2);
  if (d_sq === 0) return [];
  const d = Math.sqrt(d_sq);
  if (d > r1 + r2 || d < Math.abs(r1 - r2)) return [];

  const a = (r1 * r1 - r2 * r2 + d_sq) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const x2 = p1.x + (a * (p2.x - p1.x)) / d;
  const y2 = p1.y + (a * (p2.y - p1.y)) / d;

  return [
    { x: x2 + (h * (p2.y - p1.y)) / d, y: y2 - (h * (p2.x - p1.x)) / d },
    { x: x2 - (h * (p2.y - p1.y)) / d, y: y2 + (h * (p2.x - p1.x)) / d },
  ];
};

interface NodeRaw {
  pos: { x: number; y: number };
  u_idx: number;
  r_idx: number;
  f_idx: number;
}

const CUBE_FACES: Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];
const OFF: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };

/** Build the 3x3 graph layout (9 circles, 54 nodes) */
function buildGraph3x3() {
  const circles: GraphCircleData[] = [];
  const radii = GRAPH_RADII_3X3;

  (['U', 'F', 'R'] as const).forEach((faceName) => {
    const center = GRAPH_CENTERS[faceName];
    radii.forEach((r, idx) => {
      circles.push({
        cx: center.x,
        cy: center.y,
        r,
        face: faceName,
        radiusIndex: idx,
      });
    });
  });

  const nodeGroups: Record<Face, NodeRaw[]> = {
    U: [],
    D: [],
    L: [],
    R: [],
    F: [],
    B: [],
  };

  // U-R intersections -> F/B faces
  for (let u_idx = 0; u_idx < 3; u_idx++) {
    for (let r_idx = 0; r_idx < 3; r_idx++) {
      const ints = getCircleIntersections(GRAPH_CENTERS.U, radii[u_idx], GRAPH_CENTERS.R, radii[r_idx]);
      if (ints.length !== 2) continue;
      const data = { u_idx, r_idx, f_idx: -1 };
      if (distSq(ints[0], GRAPH_CENTERS.F) < distSq(ints[1], GRAPH_CENTERS.F)) {
        nodeGroups.F.push({ pos: ints[0], ...data });
        nodeGroups.B.push({ pos: ints[1], ...data });
      } else {
        nodeGroups.F.push({ pos: ints[1], ...data });
        nodeGroups.B.push({ pos: ints[0], ...data });
      }
    }
  }

  // U-F intersections -> R/L faces
  for (let u_idx = 0; u_idx < 3; u_idx++) {
    for (let f_idx = 0; f_idx < 3; f_idx++) {
      const ints = getCircleIntersections(GRAPH_CENTERS.U, radii[u_idx], GRAPH_CENTERS.F, radii[f_idx]);
      if (ints.length !== 2) continue;
      const data = { u_idx, f_idx, r_idx: -1 };
      if (distSq(ints[0], GRAPH_CENTERS.R) < distSq(ints[1], GRAPH_CENTERS.R)) {
        nodeGroups.R.push({ pos: ints[0], ...data });
        nodeGroups.L.push({ pos: ints[1], ...data });
      } else {
        nodeGroups.R.push({ pos: ints[1], ...data });
        nodeGroups.L.push({ pos: ints[0], ...data });
      }
    }
  }

  // F-R intersections -> U/D faces
  for (let f_idx = 0; f_idx < 3; f_idx++) {
    for (let r_idx = 0; r_idx < 3; r_idx++) {
      const ints = getCircleIntersections(GRAPH_CENTERS.F, radii[f_idx], GRAPH_CENTERS.R, radii[r_idx]);
      if (ints.length !== 2) continue;
      const data = { f_idx, r_idx, u_idx: -1 };
      if (distSq(ints[0], GRAPH_CENTERS.U) < distSq(ints[1], GRAPH_CENTERS.U)) {
        nodeGroups.U.push({ pos: ints[0], ...data });
        nodeGroups.D.push({ pos: ints[1], ...data });
      } else {
        nodeGroups.U.push({ pos: ints[1], ...data });
        nodeGroups.D.push({ pos: ints[0], ...data });
      }
    }
  }

  const nodes: GraphNodeData[] = [];
  let nodeId = 0;

  CUBE_FACES.forEach((faceName) => {
    const rawNodes = nodeGroups[faceName];
    let sortedNodes: NodeRaw[];

    switch (faceName) {
      case 'U':
        sortedNodes = rawNodes.sort((a, b) => (b.f_idx - a.f_idx) * 10 + (b.r_idx - a.r_idx));
        break;
      case 'D':
        sortedNodes = rawNodes.sort((a, b) => (a.f_idx - b.f_idx) * 10 + (b.r_idx - a.r_idx));
        break;
      case 'F':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (b.r_idx - a.r_idx));
        break;
      case 'B':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (a.r_idx - b.r_idx));
        break;
      case 'R':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (a.f_idx - b.f_idx));
        break;
      case 'L':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (b.f_idx - a.f_idx));
        break;
      default:
        sortedNodes = [];
    }

    for (let i = 0; i < 9; i++) {
      const n = sortedNodes[i];
      if (!n) continue;
      nodes.push({
        id: nodeId++,
        cx: n.pos.x,
        cy: n.pos.y,
        faceName,
        stickerIndex: OFF[faceName] + i,
        faceletOffset: i,
        u_idx: n.u_idx,
        r_idx: n.r_idx,
        f_idx: n.f_idx,
      });
    }
  });

  return { nodes, circles };
}

/** Build the proper 2x2 graph layout (6 circles, 24 nodes - NO middle slices) */
function buildGraph2x2() {
  const circles: GraphCircleData[] = [];
  const radii = GRAPH_RADII_2X2;

  (['U', 'F', 'R'] as const).forEach((faceName) => {
    const center = GRAPH_CENTERS[faceName];
    radii.forEach((r, idx) => {
      circles.push({
        cx: center.x,
        cy: center.y,
        r,
        face: faceName,
        radiusIndex: idx, // 0 = inner, 1 = outer
      });
    });
  });

  const nodeGroups: Record<Face, NodeRaw[]> = {
    U: [],
    D: [],
    L: [],
    R: [],
    F: [],
    B: [],
  };

  // U-R intersections -> F/B faces (4 pairs of points)
  for (let u_idx = 0; u_idx < 2; u_idx++) {
    for (let r_idx = 0; r_idx < 2; r_idx++) {
      const ints = getCircleIntersections(GRAPH_CENTERS.U, radii[u_idx], GRAPH_CENTERS.R, radii[r_idx]);
      if (ints.length !== 2) continue;
      const data = { u_idx, r_idx, f_idx: -1 };
      if (distSq(ints[0], GRAPH_CENTERS.F) < distSq(ints[1], GRAPH_CENTERS.F)) {
        nodeGroups.F.push({ pos: ints[0], ...data });
        nodeGroups.B.push({ pos: ints[1], ...data });
      } else {
        nodeGroups.F.push({ pos: ints[1], ...data });
        nodeGroups.B.push({ pos: ints[0], ...data });
      }
    }
  }

  // U-F intersections -> R/L faces (4 pairs of points)
  for (let u_idx = 0; u_idx < 2; u_idx++) {
    for (let f_idx = 0; f_idx < 2; f_idx++) {
      const ints = getCircleIntersections(GRAPH_CENTERS.U, radii[u_idx], GRAPH_CENTERS.F, radii[f_idx]);
      if (ints.length !== 2) continue;
      const data = { u_idx, f_idx, r_idx: -1 };
      if (distSq(ints[0], GRAPH_CENTERS.R) < distSq(ints[1], GRAPH_CENTERS.R)) {
        nodeGroups.R.push({ pos: ints[0], ...data });
        nodeGroups.L.push({ pos: ints[1], ...data });
      } else {
        nodeGroups.R.push({ pos: ints[1], ...data });
        nodeGroups.L.push({ pos: ints[0], ...data });
      }
    }
  }

  // F-R intersections -> U/D faces (4 pairs of points)
  for (let f_idx = 0; f_idx < 2; f_idx++) {
    for (let r_idx = 0; r_idx < 2; r_idx++) {
      const ints = getCircleIntersections(GRAPH_CENTERS.F, radii[f_idx], GRAPH_CENTERS.R, radii[r_idx]);
      if (ints.length !== 2) continue;
      const data = { f_idx, r_idx, u_idx: -1 };
      if (distSq(ints[0], GRAPH_CENTERS.U) < distSq(ints[1], GRAPH_CENTERS.U)) {
        nodeGroups.U.push({ pos: ints[0], ...data });
        nodeGroups.D.push({ pos: ints[1], ...data });
      } else {
        nodeGroups.U.push({ pos: ints[1], ...data });
        nodeGroups.D.push({ pos: ints[0], ...data });
      }
    }
  }

  const nodes: GraphNodeData[] = [];
  let nodeId = 0;

  // For 2x2, the 4 corner stickers of face f in order: [top-left, top-right, bottom-left, bottom-right]
  const cornerOffsetsIn54 = [0, 2, 6, 8];

  CUBE_FACES.forEach((faceName) => {
    const rawNodes = nodeGroups[faceName];
    let sortedNodes: NodeRaw[];

    switch (faceName) {
      case 'U':
        sortedNodes = rawNodes.sort((a, b) => (b.f_idx - a.f_idx) * 10 + (b.r_idx - a.r_idx));
        break;
      case 'D':
        sortedNodes = rawNodes.sort((a, b) => (a.f_idx - b.f_idx) * 10 + (b.r_idx - a.r_idx));
        break;
      case 'F':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (b.r_idx - a.r_idx));
        break;
      case 'B':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (a.r_idx - b.r_idx));
        break;
      case 'R':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (a.f_idx - b.f_idx));
        break;
      case 'L':
        sortedNodes = rawNodes.sort((a, b) => (a.u_idx - b.u_idx) * 10 + (b.f_idx - a.f_idx));
        break;
      default:
        sortedNodes = [];
    }

    for (let i = 0; i < 4; i++) {
      const n = sortedNodes[i];
      if (!n) continue;
      nodes.push({
        id: nodeId++,
        cx: n.pos.x,
        cy: n.pos.y,
        faceName,
        stickerIndex: OFF[faceName] + cornerOffsetsIn54[i],
        faceletOffset: i,
        u_idx: n.u_idx,
        r_idx: n.r_idx,
        f_idx: n.f_idx,
      });
    }
  });

  return { nodes, circles };
}

export const GRAPH_DATA_3X3 = buildGraph3x3();
export const GRAPH_DATA_2X2 = buildGraph2x2();

export function getGraphData(cubeSize: 2 | 3) {
  return cubeSize === 2 ? GRAPH_DATA_2X2 : GRAPH_DATA_3X3;
}

export interface MoveRingInfo {
  centerFace: 'U' | 'F' | 'R';
  radiusIndex: number;
  angleDegrees: number;
}

export function getMoveRingInfo(move: Move, cubeSize: 2 | 3 = 3): MoveRingInfo | null {
  const isPrime = move.includes("'");
  const isDouble = move.endsWith('2');
  const base = move[0] as string;

  let centerFace: 'U' | 'F' | 'R';
  let radiusIndex: number;
  let clockwise = true;

  if (cubeSize === 2) {
    // 2x2 Cube: only 2 rings per axis: index 0 (inner face) and index 1 (outer face)
    switch (base) {
      case 'U':
        centerFace = 'U';
        radiusIndex = 0;
        clockwise = !isPrime;
        break;
      case 'D':
        centerFace = 'U';
        radiusIndex = 1;
        clockwise = isPrime; // D' is clockwise around U center
        break;
      case 'F':
        centerFace = 'F';
        radiusIndex = 0;
        clockwise = !isPrime;
        break;
      case 'B':
        centerFace = 'F';
        radiusIndex = 1;
        clockwise = isPrime; // B' is clockwise around F center
        break;
      case 'R':
        centerFace = 'R';
        radiusIndex = 0;
        clockwise = !isPrime;
        break;
      case 'L':
        centerFace = 'R';
        radiusIndex = 1;
        clockwise = isPrime; // L' is clockwise around R center
        break;
      default:
        return null;
    }
  } else {
    // 3x3 Cube: 3 rings per axis: 0 = inner, 1 = slice, 2 = outer
    switch (base) {
      case 'U':
        centerFace = 'U';
        radiusIndex = 0;
        clockwise = !isPrime;
        break;
      case 'E':
        centerFace = 'U';
        radiusIndex = 1;
        clockwise = isPrime; // E follows D, so E' is clockwise
        break;
      case 'D':
        centerFace = 'U';
        radiusIndex = 2;
        clockwise = isPrime; // D' is clockwise around U center
        break;
      case 'F':
        centerFace = 'F';
        radiusIndex = 0;
        clockwise = !isPrime;
        break;
      case 'S':
        centerFace = 'F';
        radiusIndex = 1;
        clockwise = !isPrime; // S follows F
        break;
      case 'B':
        centerFace = 'F';
        radiusIndex = 2;
        clockwise = isPrime; // B' is clockwise around F center
        break;
      case 'R':
        centerFace = 'R';
        radiusIndex = 0;
        clockwise = !isPrime;
        break;
      case 'M':
        centerFace = 'R';
        radiusIndex = 1;
        clockwise = isPrime; // M follows L, so M' is clockwise
        break;
      case 'L':
        centerFace = 'R';
        radiusIndex = 2;
        clockwise = isPrime; // L' is clockwise around R center
        break;
      default:
        return null;
    }
  }

  const angleDegrees = isDouble ? 180 : clockwise ? 90 : -90;
  return { centerFace, radiusIndex, angleDegrees };
}

/** Check whether a given node belongs to the rotating layer of a ring */
export function isNodeInRingLayer(
  node: GraphNodeData,
  centerFace: 'U' | 'F' | 'R',
  radiusIndex: number,
  cubeSize: 2 | 3 = 3
): boolean {
  if (cubeSize === 2) {
    if (centerFace === 'U') {
      if (radiusIndex === 0) return node.faceName === 'U' || node.u_idx === 0;
      if (radiusIndex === 1) return node.faceName === 'D' || node.u_idx === 1;
    } else if (centerFace === 'F') {
      if (radiusIndex === 0) return node.faceName === 'F' || node.f_idx === 0;
      if (radiusIndex === 1) return node.faceName === 'B' || node.f_idx === 1;
    } else if (centerFace === 'R') {
      if (radiusIndex === 0) return node.faceName === 'R' || node.r_idx === 0;
      if (radiusIndex === 1) return node.faceName === 'L' || node.r_idx === 1;
    }
    return false;
  }

  // 3x3 Cube
  if (centerFace === 'U') {
    if (radiusIndex === 0) return node.faceName === 'U' || node.u_idx === 0;
    if (radiusIndex === 1) return node.u_idx === 1;
    if (radiusIndex === 2) return node.faceName === 'D' || node.u_idx === 2;
  } else if (centerFace === 'F') {
    if (radiusIndex === 0) return node.faceName === 'F' || node.f_idx === 0;
    if (radiusIndex === 1) return node.f_idx === 1;
    if (radiusIndex === 2) return node.faceName === 'B' || node.f_idx === 2;
  } else if (centerFace === 'R') {
    if (radiusIndex === 0) return node.faceName === 'R' || node.r_idx === 0;
    if (radiusIndex === 1) return node.r_idx === 1;
    if (radiusIndex === 2) return node.faceName === 'L' || node.r_idx === 2;
  }
  return false;
}
