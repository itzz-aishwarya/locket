// Memory Locket's rules, shared by Solo and the Duel: the board sizes, dealing a deck, and stars by moves.
import { pictureIds, type PictureSet } from './pictures';

export type SizeId = 16 | 20 | 30;
export const SIZES: Record<SizeId, { cols: number; rows: number; name: string }> = {
  16: { cols: 4, rows: 4, name: 'Easy' },
  20: { cols: 4, rows: 5, name: 'Medium' },
  30: { cols: 5, rows: 6, name: 'Hard' },
};
export const SIZE_IDS: SizeId[] = [16, 20, 30];
export const isSize = (n: unknown): n is SizeId => n === 16 || n === 20 || n === 30;
/** The scores table's game id for a board size (fewest moves is best). */
export const scoreId = (s: SizeId) => `memory${s}`;

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** A shuffled deck of `size` cards: `faces` first (friends' faces, as 'f:<id>'), then cute pictures to fill the pairs. */
export function deal(size: SizeId, faces: string[] = [], set: PictureSet = 'cute'): string[] {
  const pairs = size / 2;
  const chosen = [...shuffle(faces).slice(0, pairs).map((id) => `f:${id}`), ...shuffle(pictureIds(set))].slice(0, pairs);
  return shuffle([...chosen, ...chosen]);
}

/** Stars by moves (a move is turning over two cards): a perfect game is one move per pair. */
export function starsFor(size: SizeId, moves: number) {
  const pairs = size / 2;
  return moves <= Math.round(pairs * 1.5) ? 3 : moves <= Math.round(pairs * 2.2) ? 2 : 1;
}

export const clock = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
