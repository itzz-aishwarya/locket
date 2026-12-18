// Blast Run progress on the phone (localStorage 'locket.blast.v1'): each stage's best score; a stage opens once the
// one before is cleared; the sum of bests goes to the circle's board.
import { submitScore } from '../scores';

export const GAME_ID = 'blast';
const KEY = 'locket.blast.v1';
export type Save = { best: Record<number, number> };
export function loadSave(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; if (s && s.best) return { best: s.best }; } catch { /* fall through */ }
  return { best: {} };
}
export const total = (s: Save) => Object.values(s.best).reduce((a, b) => a + b, 0);
export const cleared = (s: Save, n: number) => s.best[n] !== undefined;
export const unlocked = (s: Save, n: number) => n === 1 || cleared(s, n - 1);
export function recordClear(s: Save, n: number, score: number): { save: Save; best: boolean } {
  const prev = s.best[n], best = prev === undefined || score > prev;
  const save = best ? { best: { ...s.best, [n]: score } } : s;
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing */ }
  submitScore(GAME_ID, 'all', total(save));
  return { save, best };
}
