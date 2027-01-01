import { useCubeStore } from './store';
import type { Face } from '../model';
import { DEFAULT_SCHEME } from '../render/colors';

export function FlatNet() {
  const cubeSize = useCubeStore((s) => s.cubeSize);
  const facelets54 = useCubeStore((s) => s.facelets54);
  const facelets24 = useCubeStore((s) => s.facelets24);
  const selectedStickerIdx = useCubeStore((s) => s.selectedStickerIdx);
  const paintSticker = useCubeStore((s) => s.paintSticker);
  const setSelectedStickerIdx = useCubeStore((s) => s.setSelectedStickerIdx);

  const getColorHex = (char: string): string => {
    if (char && char in DEFAULT_SCHEME) {
      const hexNum = DEFAULT_SCHEME[char as Face];
      return '#' + hexNum.toString(16).padStart(6, '0');
    }
    return '#2a2e39'; // Slate empty color
  };

  // Face order: U on top, L-F-R-B middle row, D on bottom
  const render3x3Face = (faceIndex: number, faceChar: Face) => {
    const tiles: React.ReactNode[] = [];
    const offset = faceIndex * 9;

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const idx = offset + r * 3 + c;
        const char = facelets54[idx] ?? '?';
        const isCenter = r === 1 && c === 1;
        const isSelected = selectedStickerIdx === idx;
        const color = getColorHex(char);

        tiles.push(
          <button
            key={idx}
            className={`net-tile ${isCenter ? 'center-tile' : ''} ${isSelected ? 'selected' : ''}`}
            style={{ backgroundColor: color }}
            onClick={() => {
              setSelectedStickerIdx(idx);
              paintSticker(idx);
            }}
            title={`Face ${faceChar}, sticker ${r * 3 + c + 1}${isCenter ? ' (Center - Fixed)' : ''}`}
            disabled={isCenter}
          />
        );
      }
    }

    return (
      <div className={`net-face face-${faceChar}`} key={faceChar}>
        {tiles}
      </div>
    );
  };

  const render2x2Face = (faceIndex: number, faceChar: Face) => {
    const tiles: React.ReactNode[] = [];
    const offset = faceIndex * 4;

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const idx24 = offset + r * 2 + c;
        const char = facelets24[idx24] ?? '?';
        const isSelected = selectedStickerIdx === idx24;
        const color = getColorHex(char);

        tiles.push(
          <button
            key={idx24}
            className={`net-tile tile-2x2 ${isSelected ? 'selected' : ''}`}
            style={{ backgroundColor: color }}
            onClick={() => {
              setSelectedStickerIdx(idx24);
              paintSticker(idx24);
            }}
            title={`Face ${faceChar}, corner ${r * 2 + c + 1}`}
          />
        );
      }
    }

    return (
      <div className={`net-face face-2x2 face-${faceChar}`} key={faceChar}>
        {tiles}
      </div>
    );
  };

  // Indices: 0: U, 1: R, 2: F, 3: D, 4: L, 5: B
  return (
    <div className="flat-net-wrapper">
      <div className={`flat-net-grid ${cubeSize === 2 ? 'grid-2x2' : 'grid-3x3'}`}>
        {/* Row 1: empty, U, empty, empty */}
        <div className="net-row">
          <div className="net-spacer" />
          {cubeSize === 3 ? render3x3Face(0, 'U') : render2x2Face(0, 'U')}
          <div className="net-spacer" />
          <div className="net-spacer" />
        </div>

        {/* Row 2: L, F, R, B */}
        <div className="net-row">
          {cubeSize === 3 ? render3x3Face(4, 'L') : render2x2Face(4, 'L')}
          {cubeSize === 3 ? render3x3Face(2, 'F') : render2x2Face(2, 'F')}
          {cubeSize === 3 ? render3x3Face(1, 'R') : render2x2Face(1, 'R')}
          {cubeSize === 3 ? render3x3Face(5, 'B') : render2x2Face(5, 'B')}
        </div>

        {/* Row 3: empty, D, empty, empty */}
        <div className="net-row">
          <div className="net-spacer" />
          {cubeSize === 3 ? render3x3Face(3, 'D') : render2x2Face(3, 'D')}
          <div className="net-spacer" />
          <div className="net-spacer" />
        </div>
      </div>
    </div>
  );
}
