import { BASE_MOVES, type BaseMove, type Move } from './types';

const BASE_SET = new Set<string>(BASE_MOVES);

/** Parse one token such as "R", "R'", "R2", "R2'" (typographic primes accepted). */
export function parseMove(token: string): Move {
  const t = token.replace(/[\u2019\u2032]/g, "'");
  const base = t[0];
  const rest = t.slice(1);
  if (!base || !BASE_SET.has(base) || !(rest === '' || rest === "'" || rest === '2' || rest === "2'" || rest === "'2")) {
    throw new Error(`Invalid move "${token}"`);
  }
  if (rest === '' || rest === "'") return `${base as BaseMove}${rest}` as Move;
  return `${base as BaseMove}2` as Move; // R2, R2', R'2 are all a half turn
}

/** Parse "R U R' U'" (parentheses and commas are ignored) into moves. Throws on bad tokens. */
export function parseAlgorithm(alg: string): Move[] {
  const tokens = alg.replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean);
  return tokens.map(parseMove);
}

/** Moves -> "R U R' U'". */
export function formatAlgorithm(moves: readonly Move[]): string {
  return moves.join(' ');
}

/** Inverse of a single move. */
export function invertMove(m: Move): Move {
  if (m.endsWith('2')) return m;
  if (m.endsWith("'")) return m.slice(0, -1) as Move;
  return `${m}'` as Move;
}

/** Inverse of an algorithm (string in -> string out, array in -> array out). */
export function invert(alg: string): string;
export function invert(alg: readonly Move[]): Move[];
export function invert(alg: string | readonly Move[]): string | Move[] {
  if (typeof alg === 'string') return formatAlgorithm(invert(parseAlgorithm(alg)));
  return [...alg].reverse().map(invertMove);
}

/** Plain-language description used by the Follow screen. */
export function describeMove(m: Move): string {
  const names: Record<BaseMove, string> = {
    U: 'top face', D: 'bottom face', L: 'left face', R: 'right face', F: 'front face', B: 'back face',
    M: 'middle slice (between left and right)', E: 'equator slice (between top and bottom)',
    S: 'standing slice (between front and back)',
    x: 'whole cube (like R)', y: 'whole cube (like U)', z: 'whole cube (like F)',
  };
  const base = m[0] as BaseMove;
  const dir = m.endsWith('2') ? 'a half turn (180°)' : m.endsWith("'") ? 'counter-clockwise' : 'clockwise';
  if ('xyz'.includes(base)) return `Rotate the ${names[base]} ${dir}.`;
  return `Turn the ${names[base]} ${dir}.`;
}
