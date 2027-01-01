import { Vector3, type Camera } from 'three';
import { FACES, type Face } from '../model/constants';
import type { Move, BaseMove } from '../model/types';

export const FACE_NORMALS: Record<Face, Vector3> = {
  U: new Vector3(0, 1, 0),
  D: new Vector3(0, -1, 0),
  R: new Vector3(1, 0, 0),
  L: new Vector3(-1, 0, 0),
  F: new Vector3(0, 0, 1),
  B: new Vector3(0, 0, -1),
};

export interface ViewFacing {
  front: Face;
  back: Face;
  up: Face;
  down: Face;
  right: Face;
  left: Face;
}

/**
 * Computes which physical cube face currently faces the screen's
 * Front (towards camera), Right, Up, Left, Down, and Back.
 */
export function computeViewFacing(camera: Camera): ViewFacing {
  // Vector from cube (0,0,0) towards the camera
  const toCamera = camera.position.clone().normalize();

  // Camera's local right and up in world coordinates
  const cameraRight = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
  const cameraUp = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion).normalize();

  // Find face pointing closest to camera (Front)
  let bestFrontDot = -Infinity;
  let frontFace: Face = 'F';

  for (const f of FACES) {
    const dot = FACE_NORMALS[f].dot(toCamera);
    if (dot > bestFrontDot) {
      bestFrontDot = dot;
      frontFace = f;
    }
  }

  // Find face pointing closest to camera right (Right)
  let bestRightDot = -Infinity;
  let rightFace: Face = 'R';
  for (const f of FACES) {
    if (f === frontFace || FACE_NORMALS[f].dot(FACE_NORMALS[frontFace]) === -1) continue;
    const dot = FACE_NORMALS[f].dot(cameraRight);
    if (dot > bestRightDot) {
      bestRightDot = dot;
      rightFace = f;
    }
  }

  // Find face pointing closest to camera up (Up)
  let bestUpDot = -Infinity;
  let upFace: Face = 'U';
  for (const f of FACES) {
    if (
      f === frontFace ||
      f === rightFace ||
      FACE_NORMALS[f].dot(FACE_NORMALS[frontFace]) === -1 ||
      FACE_NORMALS[f].dot(FACE_NORMALS[rightFace]) === -1
    )
      continue;
    const dot = FACE_NORMALS[f].dot(cameraUp);
    if (dot > bestUpDot) {
      bestUpDot = dot;
      upFace = f;
    }
  }

  // Opposites
  const OPPOSITE: Record<Face, Face> = {
    U: 'D',
    D: 'U',
    R: 'L',
    L: 'R',
    F: 'B',
    B: 'F',
  };

  return {
    front: frontFace,
    back: OPPOSITE[frontFace],
    right: rightFace,
    left: OPPOSITE[rightFace],
    up: upFace,
    down: OPPOSITE[upFace],
  };
}

/**
 * Maps a screen-relative move intent (e.g. user clicked F or pressed F)
 * to the actual physical face on the cube based on current camera orientation.
 */
export function mapMoveToCameraView(move: Move, camera: Camera): Move {
  const base = move[0] as BaseMove;
  const modifier = move.slice(1);

  // If rotation (x, y, z) or slices, keep as is or map if face move
  if (!['U', 'D', 'L', 'R', 'F', 'B'].includes(base)) {
    return move;
  }

  const facing = computeViewFacing(camera);
  let targetFace: Face = 'F';

  switch (base) {
    case 'F':
      targetFace = facing.front;
      break;
    case 'B':
      targetFace = facing.back;
      break;
    case 'U':
      targetFace = facing.up;
      break;
    case 'D':
      targetFace = facing.down;
      break;
    case 'R':
      targetFace = facing.right;
      break;
    case 'L':
      targetFace = facing.left;
      break;
  }

  return `${targetFace}${modifier}` as Move;
}
