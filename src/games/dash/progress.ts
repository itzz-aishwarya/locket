// Star Dash progress, kept on the phone (localStorage 'locket.dash.v2'): per level the best stars, the lockets ever
// found, the best time and most hearts; plus every heart ever collected. Total stars go to the circle's board.
import { submitScore } from '../scores';
import { LEVELS } from './levels';

export type LevelSave = { stars: number; lockets: boolean[]; time: number; hearts: number };
export type Save = { levels: Record<string, LevelSave>; hearts: number; last?: string };

// v2 (decision 111): the levels became Super Mario Bros.' 32, so everyone starts again from 1-1 (v1 saves are left alone)
const KEY = 'locket.dash.v2';
export const GAME_ID = 'dash';
/** The circle board's period: a fresh board for the new levels (decision 111; it was 'all'). */
export const BOARD = 'v2';

export function loadSave(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && typeof s === 'object' && s.levels) return { levels: s.levels, hearts: s.hearts | 0, last: s.last };
  } catch { /* fall through */ }
  return { levels: {}, hearts: 0 };
}
function write(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing: this session only */ } }

export const totalStars = (s: Save) => Object.values(s.levels).reduce((a, l) => a + (l.stars | 0), 0);
export const totalLockets = (s: Save) => Object.values(s.levels).reduce((a, l) => a + l.lockets.filter(Boolean).length, 0);
export const cleared = (s: Save, id: string) => !!s.levels[id];
export const unlocked = (s: Save, i: number) => i === 0 || cleared(s, LEVELS[i - 1].id);
/** Where the face pin stands: the last level played if it's open, else the first open level not cleared yet. */
export function current(s: Save) {
  const firstNew = LEVELS.findIndex((l, i) => unlocked(s, i) && !cleared(s, l.id));
  return firstNew >= 0 ? firstNew : LEVELS.length - 1;
}

export type Result = { id: string; stars: number; lockets: boolean[]; time: number; hearts: number; bestTime: boolean; newStars: boolean };

/** Records a finished level; returns what was new. */
export function recordClear(s: Save, r: Omit<Result, 'bestTime' | 'newStars'>): { save: Save; res: Result } {
  const prev = s.levels[r.id];
  const next: LevelSave = {
    stars: Math.max(prev?.stars ?? 0, r.stars),
    lockets: r.lockets.map((g, i) => g || !!prev?.lockets[i]),
    time: prev ? Math.min(prev.time, r.time) : r.time,
    hearts: Math.max(prev?.hearts ?? 0, r.hearts),
  };
  const save: Save = { ...s, levels: { ...s.levels, [r.id]: next }, hearts: s.hearts + r.hearts, last: r.id };
  write(save);
  submitScore(GAME_ID, BOARD, totalStars(save));
  return { save, res: { ...r, bestTime: !prev || r.time < prev.time, newStars: r.stars > (prev?.stars ?? 0) } };
}

/** Hearts picked up count toward the all-time total even when the level isn't finished. */
export function bankHearts(s: Save, n: number): Save {
  if (n <= 0) return s;
  const save = { ...s, hearts: s.hearts + n };
  write(save);
  return save;
}

export const fmtTime = (t: number) => { const s = Math.floor(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
