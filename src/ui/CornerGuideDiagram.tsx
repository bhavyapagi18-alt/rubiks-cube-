import { useState } from 'react';
import { useCubeStore } from './store';
import {
  CORNER_FACELETS,
  CORNER_NAMES,
  DEFAULT_COLOR_NAMES,
  FACELET54_TO_24,
  identifyCorner,
  type Face,
} from '../model';

interface CornerInfo {
  pos: number;
  name: string;
  label: string;
  targetColors: [Face, Face, Face]; // [U/D, lateral1, lateral2]
  facePositions: string[];
}

const CORNER_GUIDE_LIST: CornerInfo[] = [
  {
    pos: 0,
    name: 'URF',
    label: 'Top Front Right',
    targetColors: ['U', 'R', 'F'],
    facePositions: ['Top (White)', 'Right (Red)', 'Front (Green)'],
  },
  {
    pos: 1,
    name: 'UFL',
    label: 'Top Front Left',
    targetColors: ['U', 'F', 'L'],
    facePositions: ['Top (White)', 'Front (Green)', 'Left (Orange)'],
  },
  {
    pos: 2,
    name: 'ULB',
    label: 'Top Back Left',
    targetColors: ['U', 'L', 'B'],
    facePositions: ['Top (White)', 'Left (Orange)', 'Back (Blue)'],
  },
  {
    pos: 3,
    name: 'UBR',
    label: 'Top Back Right',
    targetColors: ['U', 'B', 'R'],
    facePositions: ['Top (White)', 'Back (Blue)', 'Right (Red)'],
  },
  {
    pos: 4,
    name: 'DFR',
    label: 'Bottom Front Right',
    targetColors: ['D', 'F', 'R'],
    facePositions: ['Bottom (Yellow)', 'Front (Green)', 'Right (Red)'],
  },
  {
    pos: 5,
    name: 'DLF',
    label: 'Bottom Front Left',
    targetColors: ['D', 'L', 'F'],
    facePositions: ['Bottom (Yellow)', 'Left (Orange)', 'Front (Green)'],
  },
  {
    pos: 6,
    name: 'DBL',
    label: 'Bottom Back Left (Ref)',
    targetColors: ['D', 'B', 'L'],
    facePositions: ['Bottom (Yellow)', 'Back (Blue)', 'Left (Orange)'],
  },
  {
    pos: 7,
    name: 'DRB',
    label: 'Bottom Back Right',
    targetColors: ['D', 'R', 'B'],
    facePositions: ['Bottom (Yellow)', 'Right (Red)', 'Back (Blue)'],
  },
];

export function CornerGuideDiagram() {
  const cubeSize = useCubeStore((s) => s.cubeSize);
  const facelets54 = useCubeStore((s) => s.facelets54);
  const facelets24 = useCubeStore((s) => s.facelets24);
  const selectedStickerIdx = useCubeStore((s) => s.selectedStickerIdx);
  const setSelectedStickerIdx = useCubeStore((s) => s.setSelectedStickerIdx);
  const paintSticker = useCubeStore((s) => s.paintSticker);

  const [isExpanded, setIsExpanded] = useState(true);
  const [activeLayer, setActiveLayer] = useState<'top' | 'bottom'>('top');

  const getColorHex = (face: Face): string => {
    switch (face) {
      case 'U': return '#ffffff';
      case 'D': return '#eab308';
      case 'R': return '#dc2626';
      case 'L': return '#ea580c';
      case 'F': return '#16a34a';
      case 'B': return '#2563eb';
    }
  };

  // Find if currently selected sticker belongs to a corner
  let selectedCornerPos = -1;
  if (selectedStickerIdx !== -1) {
    if (cubeSize === 3) {
      selectedCornerPos = CORNER_FACELETS.findIndex((indices) => indices.includes(selectedStickerIdx));
    } else {
      const slot54 = CORNER_FACELETS.findIndex((indices) =>
        indices.some((idx54) => FACELET54_TO_24[idx54] === selectedStickerIdx)
      );
      selectedCornerPos = slot54;
    }
  }

  // Check state of a corner on the cube
  const getCornerStatus = (info: CornerInfo) => {
    const indices54 = CORNER_FACELETS[info.pos];
    const currentColors: string[] = [];

    if (cubeSize === 3) {
      indices54.forEach((i) => currentColors.push(facelets54[i] ?? '?'));
    } else {
      indices54.forEach((i54) => {
        const i24 = FACELET54_TO_24[i54];
        currentColors.push(facelets24[i24] ?? '?');
      });
    }

    const paintedCount = currentColors.filter((c) => c !== '?').length;
    if (paintedCount === 0) return { status: 'empty', label: 'Empty' };
    if (paintedCount < 3) return { status: 'partial', label: `${paintedCount}/3 painted` };

    const id = identifyCorner(currentColors as [Face, Face, Face]);
    if (!id) return { status: 'invalid', label: 'Invalid combo' };

    if (id.piece === info.pos) {
      if (id.twist === 0) return { status: 'matched', label: '✓ Match' };
      return { status: 'twisted', label: '⟳ Twist' };
    }

    const correctSlot = CORNER_NAMES[id.piece];
    return { status: 'misplaced', label: `Goes to ${correctSlot}` };
  };

  const handleFillCornerTarget = (info: CornerInfo) => {
    const indices54 = CORNER_FACELETS[info.pos];
    const targets = info.targetColors;

    if (cubeSize === 3) {
      indices54.forEach((fIdx, i) => {
        paintSticker(fIdx, targets[i]);
      });
    } else {
      indices54.forEach((fIdx54, i) => {
        const fIdx24 = FACELET54_TO_24[fIdx54];
        if (fIdx24 !== -1) {
          paintSticker(fIdx24, targets[i]);
        }
      });
    }
  };

  const handleSelectCorner = (info: CornerInfo) => {
    const indices54 = CORNER_FACELETS[info.pos];
    if (cubeSize === 3) {
      setSelectedStickerIdx(indices54[0]);
    } else {
      const i24 = FACELET54_TO_24[indices54[0]];
      if (i24 !== -1) setSelectedStickerIdx(i24);
    }
  };

  // Corners ordered for 2D diagram:
  // Top view looking down: Back is top, Front is bottom, Left is left, Right is right.
  // [ULB (2)] [UBR (3)]
  // [UFL (1)] [URF (0)]
  // Bottom view looking up: Back is top, Front is bottom, Left is left, Right is right.
  // [DBL (6)] [DRB (7)]
  // [DLF (5)] [DFR (4)]
  const topDiagramGrid: CornerInfo[] = [
    CORNER_GUIDE_LIST[2], // ULB
    CORNER_GUIDE_LIST[3], // UBR
    CORNER_GUIDE_LIST[1], // UFL
    CORNER_GUIDE_LIST[0], // URF
  ];

  const bottomDiagramGrid: CornerInfo[] = [
    CORNER_GUIDE_LIST[6], // DBL
    CORNER_GUIDE_LIST[7], // DRB
    CORNER_GUIDE_LIST[5], // DLF
    CORNER_GUIDE_LIST[4], // DFR
  ];

  const activeDiagramGrid = activeLayer === 'top' ? topDiagramGrid : bottomDiagramGrid;

  const displayedCorners = CORNER_GUIDE_LIST.filter((c) =>
    activeLayer === 'top' ? c.pos < 4 : c.pos >= 4
  );

  return (
    <div className={`corner-guide-hud ${isExpanded ? 'expanded' : 'collapsed'}`}>
      <div className="corner-guide-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="guide-title-row">
          <span className="guide-icon">📐</span>
          <span className="guide-title">Corner Match Guide</span>
        </div>
        <button
          className="btn-toggle-hud"
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded);
          }}
        >
          {isExpanded ? '▾' : '▴'}
        </button>
      </div>

      {isExpanded && (
        <div className="corner-guide-content">
          <p className="guide-hint-text">
            Spatial diagram showing target colours and placement for each corner.
          </p>

          <div className="layer-switcher-tabs">
            <button
              className={`layer-tab-btn ${activeLayer === 'top' ? 'active' : ''}`}
              onClick={() => setActiveLayer('top')}
            >
              Top Layer (White)
            </button>
            <button
              className={`layer-tab-btn ${activeLayer === 'bottom' ? 'active' : ''}`}
              onClick={() => setActiveLayer('bottom')}
            >
              Bottom Layer (Yellow)
            </button>
          </div>

          {/* Mini Spatial 2D Diagram */}
          <div className="corner-spatial-diagram-box">
            <div className="diagram-direction-label top-label">BACK (Blue)</div>
            <div className="diagram-middle-row">
              <div className="diagram-direction-label left-label">LEFT<br />(Orange)</div>
              <div className="corner-spatial-grid">
                {activeDiagramGrid.map((info) => {
                  const statusInfo = getCornerStatus(info);
                  const isSelected = selectedCornerPos === info.pos;
                  return (
                    <div
                      key={info.pos}
                      className={`spatial-corner-cell ${isSelected ? 'selected' : ''} status-${statusInfo.status}`}
                      onClick={() => handleSelectCorner(info)}
                      title={`${info.label} (${info.name}): ${info.targetColors.join('-')}`}
                    >
                      <div className="spatial-cell-header">
                        <span className="spatial-cell-name">{info.name}</span>
                        <span className="spatial-cell-indicator" />
                      </div>
                      <div className="spatial-swatches">
                        {info.targetColors.map((c, i) => (
                          <span
                            key={i}
                            className="mini-swatch"
                            style={{
                              backgroundColor: getColorHex(c),
                              border: c === 'U' ? '1px solid #64748b' : 'none',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="diagram-direction-label right-label">RIGHT<br />(Red)</div>
            </div>
            <div className="diagram-direction-label bottom-label">FRONT (Green)</div>
          </div>

          {/* List of Corners with Details and Auto-fill */}
          <div className="corners-card-list">
            {displayedCorners.map((info) => {
              const statusInfo = getCornerStatus(info);
              const isSelected = selectedCornerPos === info.pos;

              return (
                <div
                  key={info.pos}
                  className={`corner-card-item ${isSelected ? 'selected-corner' : ''} status-${statusInfo.status}`}
                >
                  <div className="corner-card-top">
                    <span className="corner-code-badge">{info.name}</span>
                    <span className="corner-label-text">{info.label}</span>
                    <span className={`status-pill pill-${statusInfo.status}`}>
                      {statusInfo.label}
                    </span>
                  </div>

                  <div className="corner-colors-row">
                    {info.targetColors.map((colorFace, i) => (
                      <div key={i} className="color-chip-detail" title={info.facePositions[i]}>
                        <span
                          className="chip-color-square"
                          style={{
                            backgroundColor: getColorHex(colorFace),
                            border: colorFace === 'U' ? '1px solid #4a5568' : 'none',
                          }}
                        />
                        <span className="chip-color-name">
                          {DEFAULT_COLOR_NAMES[colorFace]}
                        </span>
                      </div>
                    ))}

                    <button
                      className="btn-fill-target-corner"
                      onClick={() => handleFillCornerTarget(info)}
                      title={`Paint ${info.name} corner with its matching colours`}
                    >
                      Fill
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
