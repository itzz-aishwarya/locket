// Shared high scores for the small games (009_game_scores.sql): your best per game per period, and the circle's board.
// Periods: today() for daily games, thisWeek() for weekly boards, 'all' for all-time. Bests are also kept on the phone,
// so the games work without the server.
import { supabase } from '../lib/supabase';
import { getCloud, type Member } from '../state/cloud';
import { weekKey } from '../state/game';

export const today = () => new Date().toLocaleDateString('en-CA');
export const thisWeek = () => `w${weekKey()}`;

const KEY = 'locket.scores.v1';
const local = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };
/** My best on this phone (undefined if never played). */
export const myBest = (game: string, period: string): number | undefined => local()[`${game}|${period}`];

/** Records a score; true if it's a new best. Higher is better unless `lower` (e.g. fewest moves). Sends bests to the circle. */
export function submitScore(game: string, period: string, score: number, lower = false): boolean {
  const all = local(), k = `${game}|${period}`, prev = all[k];
  const better = prev === undefined || (lower ? score < prev : score > prev);
  if (!better) return false;
  try { localStorage.setItem(KEY, JSON.stringify({ ...all, [k]: score })); } catch { /* ignore */ }
  const c = getCloud();
  if (supabase && c.circle && c.me) {
    void supabase.from('game_scores').upsert({ user_id: c.me, circle_id: c.circle, game, period, score, updated_at: new Date().toISOString() }, { onConflict: 'user_id,game,period' });
  }
  return true;
}

export type ScoreRow = { member: Member; score: number };
/** The circle's scores for a game and period, best first; null when the server has no scores table yet. */
export async function loadScores(game: string, period: string, lower = false): Promise<ScoreRow[] | null> {
  const c = getCloud();
  if (!supabase || !c.circle) return [];
  const { data, error } = await supabase.from('game_scores').select('user_id, score').eq('circle_id', c.circle).eq('game', game).eq('period', period);
  if (error) return null;
  const byId = new Map(c.members.map((m) => [m.user_id, m]));
  return (data ?? []).flatMap((r) => { const member = byId.get(r.user_id); return member ? [{ member, score: r.score }] : []; })
    .sort((a, b) => (lower ? a.score - b.score : b.score - a.score));
}
