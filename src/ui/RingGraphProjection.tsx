import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useCubeStore } from './store';
import {
  getGraphData,
  GRAPH_CENTERS,
  FACE_COLORS,
  getMoveRingInfo,
  isNodeInRingLayer,
  type GraphNodeData,
  type GraphCircleData,
} from './ringGraphMath';
import type { Move } from '../model/types';

// Audio Context for subtle mechanical ring click sounds
let audioCtx: AudioContext | null = null;
function playRingClickSound(pitch = 750, duration = 0.05, volume = 0.18) {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Audio unsupported or blocked
  }
}

const polarToCartesian = (cx: number, cy: number, r: number, angleRad: number) => ({
  x: cx + r * Math.cos(angleRad),
  y: cy + r * Math.sin(angleRad),
});

export function RingGraphProjection() {
  const facelets54 = useCubeStore((s) => s.facelets54);
  const cubeSize = useCubeStore((s) => s.cubeSize);
  const lastMoveAction = useCubeStore((s) => s.lastMoveAction);
  const play = useCubeStore((s) => s.play);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showNodeLabels, setShowNodeLabels] = useState(false);

  // Graph data based on current cube size (3x3 has 9 circles & 54 nodes; 2x2 has 6 circles & 24 nodes)
  const graphData = getGraphData(cubeSize);

  // displayFacelets holds the facelet string used to color the nodes.
  // During an animated turn, displayFacelets holds the pre-move colors so the dots physically rotate,
  // then updates to the post-move colors at the end of the rotation.
  const [displayFacelets, setDisplayFacelets] = useState<string>(facelets54);
  const displayFaceletsRef = useRef<string>(facelets54);
  displayFaceletsRef.current = displayFacelets;

  // Active ring rotation animation state
  const [activeAnimation, setActiveAnimation] = useState<{
    centerFace: 'U' | 'F' | 'R';
    radiusIndex: number;
    angle: number;
    animating: boolean;
  } | null>(null);

  // Mouse drag-to-turn ring state
  const [dragState, setDragState] = useState<{
    circle: GraphCircleData;
    startAngleRad: number;
    currentAngleRad: number;
    totalRotationRad: number;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const animTimeoutRef = useRef<number | null>(null);
  const prevMoveActionRef = useRef<typeof lastMoveAction>(null);

  // When cubeSize changes, sync facelets immediately
  useEffect(() => {
    setDisplayFacelets(facelets54);
  }, [cubeSize, facelets54]);

  // Handle live move animation when a move occurs on the cube
  useEffect(() => {
    if (!lastMoveAction) {
      setDisplayFacelets(facelets54);
      return;
    }

    // Avoid re-triggering if the same action ref is fired
    if (prevMoveActionRef.current === lastMoveAction) return;
    prevMoveActionRef.current = lastMoveAction;

    const ringInfo = getMoveRingInfo(lastMoveAction.move, cubeSize);
    if (!ringInfo) {
      // Cube rotation or non-ring move, just update facelets directly
      setDisplayFacelets(facelets54);
      return;
    }

    if (soundEnabled) {
      playRingClickSound(880, 0.07, 0.22);
    }

    if (animTimeoutRef.current) {
      clearTimeout(animTimeoutRef.current);
    }

    // Step 1: Start rotation animation using pre-move colors
    setActiveAnimation({
      centerFace: ringInfo.centerFace,
      radiusIndex: ringInfo.radiusIndex,
      angle: ringInfo.angleDegrees,
      animating: true,
    });

    // Step 2: Once the 280ms physical rotation finishes, update to new facelet colors and reset angle
    animTimeoutRef.current = window.setTimeout(() => {
      setDisplayFacelets(facelets54);
      setActiveAnimation(null);
    }, 280);

    return () => {
      if (animTimeoutRef.current) clearTimeout(animTimeoutRef.current);
    };
  }, [lastMoveAction, cubeSize, facelets54, soundEnabled]);

  const getSVGCoordsFromEvent = useCallback((e: MouseEvent | React.MouseEvent) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM()?.inverse());
    return { x: svgP.x, y: svgP.y };
  }, []);

  const handleCircleMouseDown = (e: React.MouseEvent, circle: GraphCircleData) => {
    e.preventDefault();
    e.stopPropagation();
    const coords = getSVGCoordsFromEvent(e);
    const angle = Math.atan2(coords.y - circle.cy, coords.x - circle.cx);

    if (soundEnabled) {
      playRingClickSound(440, 0.05, 0.15);
    }

    setDragState({
      circle,
      startAngleRad: angle,
      currentAngleRad: angle,
      totalRotationRad: 0,
    });
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!dragState) return;
      const coords = getSVGCoordsFromEvent(e);
      const angle = Math.atan2(coords.y - dragState.circle.cy, coords.x - dragState.circle.cx);

      let delta = angle - dragState.currentAngleRad;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;

      const newTotal = dragState.totalRotationRad + delta;
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              currentAngleRad: angle,
              totalRotationRad: newTotal,
            }
          : null
      );
    },
    [dragState, getSVGCoordsFromEvent]
  );

  const handleMouseUp = useCallback(() => {
    if (!dragState) return;
    const { circle, totalRotationRad } = dragState;
    setDragState(null);

    const quarterTurn = Math.PI / 2;
    const turns = Math.round(totalRotationRad / quarterTurn);
    if (turns === 0) return;

    let clockwiseMove: Move;
    const { face, radiusIndex } = circle;

    if (cubeSize === 2) {
      // 2x2 moves: radiusIndex 0 = inner (U, F, R), radiusIndex 1 = outer (D', B', L')
      if (radiusIndex === 0) {
        switch (face) {
          case 'U': clockwiseMove = 'U'; break;
          case 'F': clockwiseMove = 'F'; break;
          case 'R': clockwiseMove = 'R'; break;
          default: return;
        }
      } else {
        switch (face) {
          case 'U': clockwiseMove = "D'"; break;
          case 'F': clockwiseMove = "B'"; break;
          case 'R': clockwiseMove = "L'"; break;
          default: return;
        }
      }
    } else {
      // 3x3 moves
      if (radiusIndex === 1) {
        switch (face) {
          case 'U': clockwiseMove = "E'"; break;
          case 'F': clockwiseMove = 'S'; break;
          case 'R': clockwiseMove = "M'"; break;
          default: return;
        }
      } else {
        const isOuter = radiusIndex === 2;
        switch (face) {
          case 'U': clockwiseMove = isOuter ? "D'" : 'U'; break;
          case 'F': clockwiseMove = isOuter ? "B'" : 'F'; break;
          case 'R': clockwiseMove = isOuter ? "L'" : 'R'; break;
          default: return;
        }
      }
    }

    const normalizedTurns = ((turns % 4) + 4) % 4;
    if (normalizedTurns === 1) {
      play(clockwiseMove);
    } else if (normalizedTurns === 2) {
      const base = clockwiseMove.replace("'", '') as string;
      play(`${base}2` as Move);
    } else if (normalizedTurns === 3) {
      const counterMove: Move = clockwiseMove.includes("'")
        ? (clockwiseMove.replace("'", '') as Move)
        : (`${clockwiseMove}'` as Move);
      play(counterMove);
    }
  }, [dragState, cubeSize, play]);

  useEffect(() => {
    if (dragState) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, handleMouseMove, handleMouseUp]);

  // Node color resolution using displayFacelets
  const getNodeFill = (node: GraphNodeData): string => {
    const faceLetter = displayFacelets[node.stickerIndex] || node.faceName;
    return FACE_COLORS[faceLetter] || '#94a3b8';
  };

  return (
    <div className="moving-ring-panel">
      {/* Header - Cleaned up: removed MFCS badge, palette button, and collapse arrow */}
      <div className="moving-ring-header">
        <div className="header-left">
          <span className="ring-icon-indicator">◎</span>
          <span className="header-title">2D Ring Projection</span>
          <span className="size-pill">{cubeSize === 2 ? '2x2' : '3x3'}</span>
        </div>

        <div className="header-actions">
          <button
            className={`btn-header-icon ${soundEnabled ? 'active' : ''}`}
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? 'Mute ring sounds' : 'Enable ring sounds'}
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
          <button
            className={`btn-header-icon btn-abc ${showNodeLabels ? 'active' : ''}`}
            onClick={() => setShowNodeLabels(!showNodeLabels)}
            title="Toggle facelet notation labels"
          >
            abc
          </button>
        </div>
      </div>

      {/* Main Graph Content - Exactly matching size of first screenshot */}
      <div className="moving-ring-body">
        <div className="svg-container">
          <svg
            ref={svgRef}
            viewBox="-40 -40 480 480"
            className={`ring-svg ${dragState ? 'dragging' : ''}`}
          >
            <defs>
              <filter id="ring-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <radialGradient id="space-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0b0e14" />
                <stop offset="70%" stopColor="#06070a" />
                <stop offset="100%" stopColor="#020305" />
              </radialGradient>
            </defs>

            {/* Background */}
            <rect x="-40" y="-40" width="480" height="480" fill="url(#space-grad)" rx="14" />

            {/* Decorative cosmic stars matching Screenshot 1 */}
            <g opacity="0.3">
              {[
                { cx: 30, cy: 30, r: 1 },
                { cx: 80, cy: 120, r: 1.2 },
                { cx: 380, cy: 60, r: 1 },
                { cx: 420, cy: 220, r: 1.4 },
                { cx: 30, cy: 360, r: 1.1 },
                { cx: 370, cy: 390, r: 1.3 },
                { cx: 200, cy: 15, r: 1 },
                { cx: 280, cy: 10, r: 1.2 },
                { cx: 120, cy: 410, r: 1 },
              ].map((s, idx) => (
                <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} fill="#ffffff" />
              ))}
            </g>

            {/* Concentric Rings (9 circles for 3x3, 6 circles for 2x2) */}
            <g className="rings-group">
              {graphData.circles.map((circle, i) => {
                const isActive =
                  (activeAnimation &&
                    activeAnimation.centerFace === circle.face &&
                    activeAnimation.radiusIndex === circle.radiusIndex) ||
                  (dragState &&
                    dragState.circle.face === circle.face &&
                    dragState.circle.radiusIndex === circle.radiusIndex);

                return (
                  <g key={i}>
                    {/* Visual Ring Stroke */}
                    <circle
                      cx={circle.cx}
                      cy={circle.cy}
                      r={circle.r}
                      stroke={isActive ? '#ffffff' : '#334155'}
                      strokeWidth={isActive ? 3.5 : 1.6}
                      strokeOpacity={isActive ? 0.95 : 0.45}
                      fill="none"
                      filter={isActive ? 'url(#ring-glow)' : undefined}
                      className={isActive ? 'ring-active-glow' : ''}
                    />

                    {/* Invisible thicker hit ring for smooth mouse dragging */}
                    <circle
                      cx={circle.cx}
                      cy={circle.cy}
                      r={circle.r}
                      stroke="transparent"
                      strokeWidth={18}
                      fill="none"
                      className="ring-hitbox"
                      onMouseDown={(e) => handleCircleMouseDown(e, circle)}
                    >
                      <title>{`Drag to turn ${circle.face} layer`}</title>
                    </circle>
                  </g>
                );
              })}
            </g>

            {/* Dragging active angle tracer arc */}
            {dragState && dragState.totalRotationRad !== 0 && (
              (() => {
                const { circle, startAngleRad, totalRotationRad } = dragState;
                const currentAngle = startAngleRad + totalRotationRad;
                const startPt = polarToCartesian(circle.cx, circle.cy, circle.r, startAngleRad);
                const endPt = polarToCartesian(circle.cx, circle.cy, circle.r, currentAngle);
                const largeArc = Math.abs(totalRotationRad % (2 * Math.PI)) > Math.PI ? 1 : 0;
                const sweep = totalRotationRad > 0 ? 1 : 0;
                const pathData = `M ${startPt.x} ${startPt.y} A ${circle.r} ${circle.r} 0 ${largeArc} ${sweep} ${endPt.x} ${endPt.y}`;
                return (
                  <path
                    d={pathData}
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    filter="url(#ring-glow)"
                    style={{ pointerEvents: 'none' }}
                  />
                );
              })()
            )}

            {/* Nodes: 54 Facelet Dots for 3x3, 24 Facelet Dots for 2x2 */}
            <g className="nodes-group">
              {graphData.nodes.map((node) => {
                let isMoving = false;
                let rotCenter = { x: 0, y: 0 };
                let rotAngle = 0;

                if (
                  activeAnimation &&
                  isNodeInRingLayer(node, activeAnimation.centerFace, activeAnimation.radiusIndex, cubeSize)
                ) {
                  isMoving = true;
                  rotCenter = GRAPH_CENTERS[activeAnimation.centerFace];
                  rotAngle = activeAnimation.animating ? activeAnimation.angle : 0;
                } else if (
                  dragState &&
                  isNodeInRingLayer(node, dragState.circle.face, dragState.circle.radiusIndex, cubeSize)
                ) {
                  isMoving = true;
                  rotCenter = { x: dragState.circle.cx, y: dragState.circle.cy };
                  rotAngle = (dragState.totalRotationRad * 180) / Math.PI;
                }

                const fillColor = getNodeFill(node);
                const isCenterNode = cubeSize === 3 && node.faceletOffset === 4;
                const dotRadius = cubeSize === 2 ? 8.5 : isCenterNode ? 8.5 : 7.2;

                return (
                  <g
                    key={node.id}
                    style={{
                      transform: isMoving ? `rotate(${rotAngle}deg)` : 'rotate(0deg)',
                      transformOrigin: `${rotCenter.x}px ${rotCenter.y}px`,
                      transition:
                        activeAnimation && activeAnimation.animating
                          ? 'transform 280ms cubic-bezier(0.2, 0.85, 0.35, 1)'
                          : 'none',
                    }}
                  >
                    <circle
                      cx={node.cx}
                      cy={node.cy}
                      r={dotRadius}
                      fill={fillColor}
                      stroke="#0b0e14"
                      strokeWidth={1.8}
                      className="node-dot"
                    />
                    {isCenterNode && (
                      <circle cx={node.cx} cy={node.cy} r={2.2} fill="rgba(0, 0, 0, 0.55)" />
                    )}
                    {showNodeLabels && (
                      <text
                        x={node.cx}
                        y={node.cy + 3.5}
                        textAnchor="middle"
                        fill="rgba(0,0,0,0.85)"
                        fontSize="8"
                        fontWeight="bold"
                        style={{ pointerEvents: 'none', userSelect: 'none' }}
                      >
                        {node.faceName}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
