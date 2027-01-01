import { useMemo } from 'react';
import { useCubeStore } from './store';
import {
  computePaintCounts,
  getStickerConstraints3x3,
  getStickerConstraints2x2,
  type Face,
} from '../model';

export function PaintPanel() {
  const cubeSize = useCubeStore((s) => s.cubeSize);
  const facelets54 = useCubeStore((s) => s.facelets54);
  const facelets24 = useCubeStore((s) => s.facelets24);
  const selectedColor = useCubeStore((s) => s.selectedColor);
  const setSelectedColor = useCubeStore((s) => s.setSelectedColor);
  const selectedStickerIdx = useCubeStore((s) => s.selectedStickerIdx);
  const validationErrors = useCubeStore((s) => s.validationErrors);
  const isSolving = useCubeStore((s) => s.isSolving);
  const solveError = useCubeStore((s) => s.solveError);
  const triggerSolve = useCubeStore((s) => s.triggerSolve);
  const clearColors = useCubeStore((s) => s.clearColors);
  const fillSolved = useCubeStore((s) => s.fillSolved);
  const autoFillPossible = useCubeStore((s) => s.autoFillPossible);

  const currentFacelets = cubeSize === 3 ? facelets54 : facelets24;
  const countsData = useMemo(
    () => computePaintCounts(currentFacelets, cubeSize),
    [currentFacelets, cubeSize]
  );

  const totalPaintable = cubeSize === 3 ? 48 : 24; // 3x3 centers are fixed (6 fixed, 48 paintable)
  const remainingCount = countsData.totalRemaining;
  const progressPercent = Math.round(((totalPaintable - remainingCount) / totalPaintable) * 100);

  // Live constraints for the selected sticker
  const constraint = useMemo(() => {
    if (selectedStickerIdx === -1) return null;
    return cubeSize === 3
      ? getStickerConstraints3x3(facelets54, selectedStickerIdx)
      : getStickerConstraints2x2(facelets24, selectedStickerIdx);
  }, [cubeSize, facelets54, facelets24, selectedStickerIdx]);

  const paletteItems: { face: Face; name: string; hex: string; keyNum: number }[] = [
    { face: 'U', name: 'White', hex: '#ffffff', keyNum: 1 },
    { face: 'R', name: 'Red', hex: '#dc2626', keyNum: 2 },
    { face: 'F', name: 'Green', hex: '#16a34a', keyNum: 3 },
    { face: 'D', name: 'Yellow', hex: '#eab308', keyNum: 4 },
    { face: 'L', name: 'Orange', hex: '#ea580c', keyNum: 5 },
    { face: 'B', name: 'Blue', hex: '#2563eb', keyNum: 6 },
  ];

  const canSolve = remainingCount === 0 && validationErrors.length === 0;

  return (
    <div className="paint-panel">
      {/* Title & Progress bar matching Screenshot 1 */}
      <div className="paint-header">
        <h2 className="paint-title">
          {remainingCount === 0 ? 'All stickers painted!' : `${remainingCount} stickers left to paint.`}
        </h2>
        <div className="progress-bar-bg">
          <div className="progress-bar-fill" style={{ width: `${Math.max(5, progressPercent)}%` }} />
        </div>
      </div>

      {/* Palette swatches */}
      <div className="palette-grid">
        {paletteItems.map((item) => {
          const isSelected = selectedColor === item.face;
          const remaining = countsData.remaining[item.face];
          const isBlocked = constraint ? !constraint.allowed.includes(item.face) : remaining <= 0;
          const blockedReason = constraint?.blockedReasons[item.face] ?? (remaining <= 0 ? 'Limit reached' : '');

          return (
            <button
              key={item.face}
              className={`palette-swatch-btn ${isSelected ? 'selected' : ''} ${isBlocked ? 'disabled' : ''}`}
              onClick={() => setSelectedColor(item.face)}
              title={isBlocked ? `Blocked: ${blockedReason}` : `${item.name} (${remaining} left)`}
            >
              <div
                className="swatch-color"
                style={{
                  backgroundColor: item.hex,
                  border: item.face === 'U' ? '1px solid #4a5568' : 'none',
                }}
              />
              <span className="swatch-name">{item.name}</span>
              <span className="swatch-count">{remaining} left</span>
            </button>
          );
        })}

        {/* Eraser */}
        <button
          className={`palette-swatch-btn ${selectedColor === 'ERASER' ? 'selected' : ''}`}
          onClick={() => setSelectedColor('ERASER')}
          title="Eraser: clear painted sticker back to empty"
        >
          <div className="swatch-color eraser-swatch" />
          <span className="swatch-name">Eraser</span>
          <span className="swatch-count">Clear</span>
        </button>
      </div>

      <p className="palette-hint">Keys 1–6 pick a color.</p>

      {/* Validation / error alert if any */}
      {(validationErrors.length > 0 || solveError) && (
        <div className="validation-error-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div className="error-text">
            <strong>Check your cube:</strong>
            <p>{solveError ?? validationErrors[0]?.message}</p>
          </div>
        </div>
      )}

      {/* Big Solve button matching Screenshot 1 */}
      <button
        className={`solve-main-btn ${canSolve ? 'ready' : 'disabled'}`}
        disabled={!canSolve || isSolving}
        onClick={() => triggerSolve('quick')}
      >
        {isSolving ? 'Solving in background...' : 'Solve'}
      </button>

      {/* Action links at bottom */}
      <div className="paint-actions-row">
        <button className="action-link-btn" onClick={clearColors}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          Clear colors
        </button>

        <button className="action-link-btn" onClick={fillSolved}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
          </svg>
          Fill solved
        </button>

        <button className="action-link-btn" onClick={autoFillPossible} title="Auto-fill stickers with only 1 possible colour">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
          </svg>
          Auto-fill
        </button>
      </div>
    </div>
  );
}
