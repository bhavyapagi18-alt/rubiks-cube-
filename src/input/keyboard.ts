import type { Move } from '../model/types';

export interface KeyboardHandlerOptions {
  onMove: (move: Move) => void;
  onUndo: () => void;
  onColorSelect?: (colorNumber: number) => void;
  isViewRelative?: () => boolean;
  mapViewMove?: (move: Move) => Move;
}

export function setupKeyboardListener(options: KeyboardHandlerOptions): () => void {
  const handler = (e: KeyboardEvent) => {
    // Ignore keypresses if typing in input or textarea
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      options.onUndo();
      return;
    }

    // Number keys 1-6 for palette
    if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
      options.onColorSelect?.(Number(e.key));
      return;
    }

    const key = e.key.toUpperCase();
    const isShift = e.shiftKey;

    const faceMoves = ['U', 'D', 'L', 'R', 'F', 'B'];
    const sliceMoves = ['M', 'E', 'S'];
    const rotationMoves = ['X', 'Y', 'Z'];

    if (faceMoves.includes(key)) {
      e.preventDefault();
      const rawMove = `${key}${isShift ? "'" : ''}` as Move;
      const finalMove = options.isViewRelative?.() && options.mapViewMove ? options.mapViewMove(rawMove) : rawMove;
      options.onMove(finalMove);
      return;
    }

    if (sliceMoves.includes(key)) {
      e.preventDefault();
      const rawMove = `${key}${isShift ? "'" : ''}` as Move;
      options.onMove(rawMove);
      return;
    }

    if (rotationMoves.includes(key)) {
      e.preventDefault();
      const rot = key.toLowerCase();
      const rawMove = `${rot}${isShift ? "'" : ''}` as Move;
      options.onMove(rawMove);
      return;
    }
  };

  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
