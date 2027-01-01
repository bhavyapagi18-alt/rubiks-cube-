import { describe, it, expect } from 'vitest';
import {
  GRAPH_DATA_3X3,
  GRAPH_DATA_2X2,
  getMoveRingInfo,
  isNodeInRingLayer,
} from '../src/ui/ringGraphMath';

describe('ringGraphMath', () => {
  it('generates exactly 54 nodes and 9 circles for 3x3', () => {
    expect(GRAPH_DATA_3X3.nodes).toHaveLength(54);
    expect(GRAPH_DATA_3X3.circles).toHaveLength(9);
    const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
    faces.forEach((f) => {
      const nodesOnFace = GRAPH_DATA_3X3.nodes.filter((n) => n.faceName === f);
      expect(nodesOnFace).toHaveLength(9);
    });
  });

  it('generates exactly 24 nodes and 6 circles for 2x2', () => {
    expect(GRAPH_DATA_2X2.nodes).toHaveLength(24);
    expect(GRAPH_DATA_2X2.circles).toHaveLength(6);
    const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
    faces.forEach((f) => {
      const nodesOnFace = GRAPH_DATA_2X2.nodes.filter((n) => n.faceName === f);
      expect(nodesOnFace).toHaveLength(4);
    });
  });

  it('correctly maps 3x3 moves to ring centers and angles', () => {
    expect(getMoveRingInfo('U', 3)).toEqual({ centerFace: 'U', radiusIndex: 0, angleDegrees: 90 });
    expect(getMoveRingInfo("U'", 3)).toEqual({ centerFace: 'U', radiusIndex: 0, angleDegrees: -90 });
    expect(getMoveRingInfo('D', 3)).toEqual({ centerFace: 'U', radiusIndex: 2, angleDegrees: -90 });
    expect(getMoveRingInfo("D'", 3)).toEqual({ centerFace: 'U', radiusIndex: 2, angleDegrees: 90 });
    expect(getMoveRingInfo('R', 3)).toEqual({ centerFace: 'R', radiusIndex: 0, angleDegrees: 90 });
    expect(getMoveRingInfo('F', 3)).toEqual({ centerFace: 'F', radiusIndex: 0, angleDegrees: 90 });
  });

  it('correctly maps 2x2 moves to 2-ring setup (inner=0, outer=1)', () => {
    expect(getMoveRingInfo('U', 2)).toEqual({ centerFace: 'U', radiusIndex: 0, angleDegrees: 90 });
    expect(getMoveRingInfo("U'", 2)).toEqual({ centerFace: 'U', radiusIndex: 0, angleDegrees: -90 });
    expect(getMoveRingInfo('D', 2)).toEqual({ centerFace: 'U', radiusIndex: 1, angleDegrees: -90 });
    expect(getMoveRingInfo("D'", 2)).toEqual({ centerFace: 'U', radiusIndex: 1, angleDegrees: 90 });
    expect(getMoveRingInfo('R', 2)).toEqual({ centerFace: 'R', radiusIndex: 0, angleDegrees: 90 });
    expect(getMoveRingInfo('L', 2)).toEqual({ centerFace: 'R', radiusIndex: 1, angleDegrees: -90 });
  });

  it('identifies nodes in 3x3 turning layers', () => {
    const uInnerNodes = GRAPH_DATA_3X3.nodes.filter((n) => isNodeInRingLayer(n, 'U', 0, 3));
    expect(uInnerNodes).toHaveLength(21); // 9 on U face + 12 adjacent
    const eSliceNodes = GRAPH_DATA_3X3.nodes.filter((n) => isNodeInRingLayer(n, 'U', 1, 3));
    expect(eSliceNodes).toHaveLength(12);
  });

  it('identifies nodes in 2x2 turning layers', () => {
    const uInnerNodes = GRAPH_DATA_2X2.nodes.filter((n) => isNodeInRingLayer(n, 'U', 0, 2));
    expect(uInnerNodes).toHaveLength(12); // 4 on U face + 8 adjacent
    const dOuterNodes = GRAPH_DATA_2X2.nodes.filter((n) => isNodeInRingLayer(n, 'U', 1, 2));
    expect(dOuterNodes).toHaveLength(12); // 4 on D face + 8 adjacent
  });
});
