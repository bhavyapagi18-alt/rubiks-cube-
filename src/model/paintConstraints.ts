import {
  CORNER_FACELETS,
  CORNER_NAMES,
  DEFAULT_COLOR_NAMES,
  EDGE_FACELETS,
  EDGE_NAMES,
  FACELET24_TO_54,
  FACES,
  OPPOSITE,
  type Face,
} from './constants';
import { identifyCorner, identifyEdge } from './facelets';

export interface StickerConstraint {
  allowed: Face[];
  blockedReasons: Partial<Record<Face, string>>;
  canAutoFill: boolean;
  forcedColor: Face | null;
}

export interface PaintCounts {
  counts: Record<Face, number>;
  remaining: Record<Face, number>;
  totalRemaining: number;
}

/**
 * Computes painted counts and remaining quotas per colour.
 */
export function computePaintCounts(facelets: string, size: 2 | 3): PaintCounts {
  const maxPerColor = size === 3 ? 9 : 4;
  const counts = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 } as Record<Face, number>;

  for (let i = 0; i < facelets.length; i++) {
    const c = facelets[i] as Face;
    if (FACES.includes(c)) {
      counts[c] = (counts[c] ?? 0) + 1;
    }
  }

  const remaining = {} as Record<Face, number>;
  let totalRemaining = 0;
  for (const f of FACES) {
    const rem = Math.max(0, maxPerColor - counts[f]);
    remaining[f] = rem;
    totalRemaining += rem;
  }

  return { counts, remaining, totalRemaining };
}

/**
 * Given the current 54-facelet string (using '?' for unpainted stickers)
 * and a selected facelet index (0-53), determine which colours are valid
 * and why invalid colours are blocked.
 */
export function getStickerConstraints3x3(
  facelets54: string,
  stickerIdx: number,
  colorNames: Record<Face, string> = DEFAULT_COLOR_NAMES,
): StickerConstraint {
  const blockedReasons: Partial<Record<Face, string>> = {};
  const maxCount = 9;

  // 1. Center stickers on 3x3 are fixed
  const isCenter = [4, 13, 22, 31, 40, 49].includes(stickerIdx);
  if (isCenter) {
    const currentColor = facelets54[stickerIdx] as Face;
    for (const f of FACES) {
      if (f !== currentColor) {
        blockedReasons[f] = 'Centre stickers are fixed and define the colour scheme.';
      }
    }
    return {
      allowed: [currentColor],
      blockedReasons,
      canAutoFill: false,
      forcedColor: null,
    };
  }

  // Count current painted colors (excluding current sticker's color if already painted)
  const currentColorOnSticker = facelets54[stickerIdx];
  const counts = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 } as Record<Face, number>;
  for (let i = 0; i < 54; i++) {
    if (i === stickerIdx) continue;
    const c = facelets54[i] as Face;
    if (FACES.includes(c)) counts[c] = (counts[c] ?? 0) + 1;
  }

  // Which pieces are already used elsewhere on the cube?
  const usedCorners = new Map<number, number>(); // pieceId -> pos
  for (let pos = 0; pos < 8; pos++) {
    const fIndices = CORNER_FACELETS[pos];
    if (fIndices.includes(stickerIdx)) continue; // ignore the current corner
    const stickers = fIndices.map((k) => facelets54[k]);
    if (stickers.every((c) => FACES.includes(c as Face))) {
      const id = identifyCorner(stickers as [Face, Face, Face]);
      if (id) usedCorners.set(id.piece, pos);
    }
  }

  const usedEdges = new Map<number, number>(); // pieceId -> pos
  for (let pos = 0; pos < 12; pos++) {
    const fIndices = EDGE_FACELETS[pos];
    if (fIndices.includes(stickerIdx)) continue; // ignore the current edge
    const stickers = fIndices.map((k) => facelets54[k]);
    if (stickers.every((c) => FACES.includes(c as Face))) {
      const id = identifyEdge(stickers as [Face, Face]);
      if (id) usedEdges.set(id.piece, pos);
    }
  }

  // Find if this sticker is on a corner
  const cornerPos = CORNER_FACELETS.findIndex((indices) => indices.includes(stickerIdx));
  // Find if this sticker is on an edge
  const edgePos = EDGE_FACELETS.findIndex((indices) => indices.includes(stickerIdx));

  const allowed: Face[] = [];

  for (const candidate of FACES) {
    const candName = colorNames[candidate];

    // Check count limit
    if (counts[candidate] >= maxCount) {
      blockedReasons[candidate] = `Maximum ${candName} stickers reached (${maxCount}/${maxCount}).`;
      continue;
    }

    if (cornerPos !== -1) {
      const indices = CORNER_FACELETS[cornerPos];
      const slotIdx = indices.indexOf(stickerIdx);
      const otherSlots = [0, 1, 2].filter((i) => i !== slotIdx);
      const otherColors = otherSlots.map((i) => facelets54[indices[i]]);

      let valid = true;

      // Rule: cannot repeat colour on the same corner
      for (const oc of otherColors) {
        if (oc === candidate) {
          blockedReasons[candidate] = `A corner cannot have two ${candName} stickers.`;
          valid = false;
          break;
        }
      }
      if (!valid) continue;

      // Rule: cannot have opposite colours on the same corner
      for (const oc of otherColors) {
        if (FACES.includes(oc as Face) && OPPOSITE[candidate] === oc) {
          const oppName = colorNames[oc as Face];
          blockedReasons[candidate] = `Opposite colours cannot meet on a corner (${candName} opposite ${oppName}).`;
          valid = false;
          break;
        }
      }
      if (!valid) continue;

      // If both other stickers are already painted, check full corner validity & uniqueness
      if (otherColors.every((oc) => FACES.includes(oc as Face))) {
        const fullCorner: [Face, Face, Face] = ['U', 'U', 'U'];
        fullCorner[slotIdx] = candidate;
        fullCorner[otherSlots[0]] = otherColors[0] as Face;
        fullCorner[otherSlots[1]] = otherColors[1] as Face;

        const id = identifyCorner(fullCorner);
        if (!id) {
          blockedReasons[candidate] = `No corner with this colour combination and clockwise orientation exists.`;
          continue;
        }

        const existingPos = usedCorners.get(id.piece);
        if (existingPos !== undefined && existingPos !== cornerPos) {
          blockedReasons[candidate] = `This corner piece is already placed at ${CORNER_NAMES[existingPos]}.`;
          continue;
        }
      }
    } else if (edgePos !== -1) {
      const indices = EDGE_FACELETS[edgePos];
      const slotIdx = indices.indexOf(stickerIdx);
      const otherIdx = slotIdx === 0 ? 1 : 0;
      const otherColor = facelets54[indices[otherIdx]];

      if (otherColor === candidate) {
        blockedReasons[candidate] = `An edge cannot have two ${candName} stickers.`;
        continue;
      }

      if (FACES.includes(otherColor as Face)) {
        if (OPPOSITE[candidate] === otherColor) {
          const oppName = colorNames[otherColor as Face];
          blockedReasons[candidate] = `Opposite colours cannot meet on an edge (${candName} opposite ${oppName}).`;
          continue;
        }

        const fullEdge: [Face, Face] = slotIdx === 0 ? [candidate, otherColor as Face] : [otherColor as Face, candidate];
        const id = identifyEdge(fullEdge);
        if (!id) {
          blockedReasons[candidate] = `No edge with ${candName} and ${colorNames[otherColor as Face]} exists.`;
          continue;
        }

        const existingPos = usedEdges.get(id.piece);
        if (existingPos !== undefined && existingPos !== edgePos) {
          blockedReasons[candidate] = `This edge piece is already placed at ${EDGE_NAMES[existingPos]}.`;
          continue;
        }
      }
    }

    allowed.push(candidate);
  }

  const canAutoFill = allowed.length === 1 && currentColorOnSticker !== allowed[0];
  const forcedColor = allowed.length === 1 ? allowed[0] : null;

  return { allowed, blockedReasons, canAutoFill, forcedColor };
}

/**
 * Given the current 24-facelet string (using '?' for unpainted stickers)
 * and a selected facelet index (0-23), determine which colours are valid.
 */
export function getStickerConstraints2x2(
  facelets24: string,
  sticker24Idx: number,
  colorNames: Record<Face, string> = DEFAULT_COLOR_NAMES,
): StickerConstraint {
  const maxCount = 4;
  const blockedReasons: Partial<Record<Face, string>> = {};

  // Map 24 facelets to 54 format with '?'
  const f54: string[] = new Array<string>(54).fill('?');
  for (let i = 0; i < 24; i++) {
    f54[FACELET24_TO_54[i]] = facelets24[i] ?? '?';
  }

  const sticker54Idx = FACELET24_TO_54[sticker24Idx];

  // Count painted colors
  const counts = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 } as Record<Face, number>;
  for (let i = 0; i < 24; i++) {
    if (i === sticker24Idx) continue;
    const c = facelets24[i] as Face;
    if (FACES.includes(c)) counts[c] = (counts[c] ?? 0) + 1;
  }

  // Which corners are already placed elsewhere
  const usedCorners = new Map<number, number>();
  for (let pos = 0; pos < 8; pos++) {
    const indices = CORNER_FACELETS[pos];
    if (indices.includes(sticker54Idx)) continue;
    const stickers = indices.map((k) => f54[k]);
    if (stickers.every((c) => FACES.includes(c as Face))) {
      const id = identifyCorner(stickers as [Face, Face, Face]);
      if (id) usedCorners.set(id.piece, pos);
    }
  }

  const cornerPos = CORNER_FACELETS.findIndex((indices) => indices.includes(sticker54Idx));
  const allowed: Face[] = [];

  for (const candidate of FACES) {
    const candName = colorNames[candidate];

    if (counts[candidate] >= maxCount) {
      blockedReasons[candidate] = `Maximum ${candName} stickers reached (${maxCount}/${maxCount}).`;
      continue;
    }

    if (cornerPos !== -1) {
      const indices = CORNER_FACELETS[cornerPos];
      const slotIdx = indices.indexOf(sticker54Idx);
      const otherSlots = [0, 1, 2].filter((i) => i !== slotIdx);
      const otherColors = otherSlots.map((i) => f54[indices[i]]);

      let valid = true;

      for (const oc of otherColors) {
        if (oc === candidate) {
          blockedReasons[candidate] = `A corner cannot have two ${candName} stickers.`;
          valid = false;
          break;
        }
      }
      if (!valid) continue;

      for (const oc of otherColors) {
        if (FACES.includes(oc as Face) && OPPOSITE[candidate] === oc) {
          const oppName = colorNames[oc as Face];
          blockedReasons[candidate] = `Opposite colours cannot meet on a corner (${candName} opposite ${oppName}).`;
          valid = false;
          break;
        }
      }
      if (!valid) continue;

      if (otherColors.every((oc) => FACES.includes(oc as Face))) {
        const fullCorner: [Face, Face, Face] = ['U', 'U', 'U'];
        fullCorner[slotIdx] = candidate;
        fullCorner[otherSlots[0]] = otherColors[0] as Face;
        fullCorner[otherSlots[1]] = otherColors[1] as Face;

        const id = identifyCorner(fullCorner);
        if (!id) {
          blockedReasons[candidate] = `No corner with this colour combination exists in standard chirality.`;
          continue;
        }

        const existingPos = usedCorners.get(id.piece);
        if (existingPos !== undefined && existingPos !== cornerPos) {
          blockedReasons[candidate] = `This corner is already used at ${CORNER_NAMES[existingPos]}.`;
          continue;
        }
      }
    }

    allowed.push(candidate);
  }

  const currentColor = facelets24[sticker24Idx];
  const canAutoFill = allowed.length === 1 && currentColor !== allowed[0];
  const forcedColor = allowed.length === 1 ? allowed[0] : null;

  return { allowed, blockedReasons, canAutoFill, forcedColor };
}
