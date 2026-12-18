// Bounce progress on the phone (localStorage 'locket.bounce.v1'): each level's best score. A level opens once the one
// before it is cleared. The sum of your best scores goes to the circle's board.
import { submitScore } from '../scores';

export const GAME_ID = 'bounce';
const KEY = 'locket.bounce.v1';
export type Save = { best: Record<number, number> };

export function loadSave(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; if (s && s.best) return { best: s.best }; } catch { /* fall through */ }
  return { best: {} };
}
export const total = (s: Save) => Object.values(s.best).reduce((a, b) => a + b, 0);
export const cleared = (s: Save, n: number) => s.best[n] !== undefined;
export const unlocked = (s: Save, n: number) => n === 1 || cleared(s, n - 1);

/** Records a cleared level; returns the new save and whether the score is a best. */
export function recordClear(s: Save, n: number, score: number): { save: Save; best: boolean } {
  const prev = s.best[n];
  const best = prev === undefined || score > prev;
  const save = best ? { best: { ...s.best, [n]: score } } : s;
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private browsing */ }
  submitScore(GAME_ID, 'all', total(save));
  return { save, best };
}
