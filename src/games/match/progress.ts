// Pastel Match level progress, kept on the phone (localStorage 'locket.match.v1'): the best stars per level. Total
// stars go to the circle's board as 'match_stars'.
import { submitScore } from '../scores';
import { LEVELS } from './levels';

const KEY = 'locket.match.v1';
export type Save = { stars: Record<string, number> };

export function loadSave(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && typeof s === 'object' && s.stars) return { stars: s.stars };
  } catch { /* fall through */ }
  return { stars: {} };
}
const write = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing: this session only */ } };

export const starsOf = (s: Save, id: string) => s.stars[id] ?? 0;
export const cleared = (s: Save, id: string) => starsOf(s, id) > 0;
export const totalStars = (s: Save) => Object.values(s.stars).reduce((a, n) => a + n, 0);
/** A level opens when the one before it is cleared. */
export const unlocked = (s: Save, i: number) => i === 0 || cleared(s, LEVELS[i - 1].id);
/** The first open level not cleared yet (or the last, once everything is). */
export const current = (s: Save) => { const i = LEVELS.findIndex((l, k) => unlocked(s, k) && !cleared(s, l.id)); return i >= 0 ? i : LEVELS.length - 1; };

/** Records a cleared level; returns the save and whether the stars improved. */
export function recordClear(s: Save, id: string, stars: number): { save: Save; newStars: boolean } {
  const prev = starsOf(s, id);
  if (stars <= prev) return { save: s, newStars: false };
  const save = { stars: { ...s.stars, [id]: stars } };
  write(save);
  submitScore('match_stars', 'all', totalStars(save));
  return { save, newStars: true };
}
