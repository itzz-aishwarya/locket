// Wrap It Up! on the server: the Daily gift's results for the circle (supabase/migrations/004_wrap.sql), and the
// challenges friends sent in Chat. Without the server (or before 004 has run) the game still plays on the phone.
import { getCloud, loadChat, type Member } from '../state/cloud';
import { supabase } from '../lib/supabase';
import { challengeDone, type Puzzle, readChallenge } from './engine';

/** Saves my moves for the day (only called with a new best). */
export async function submitDaily(day: string, moves: number) {
  const c = getCloud();
  if (!supabase || !c.circle || !c.me) return;
  await supabase.from('wrap_daily').upsert({ circle_id: c.circle, user_id: c.me, day, moves, updated_at: new Date().toISOString() }, { onConflict: 'user_id,day' });
}

export type DailyRow = { member: Member; moves: number };
/** The circle's results for a day, fewest moves first; null when the server has no results table yet. */
export async function dailyBoard(day: string): Promise<DailyRow[] | null> {
  const c = getCloud();
  if (!supabase || !c.circle) return [];
  const { data, error } = await supabase.from('wrap_daily').select('user_id, moves, updated_at').eq('circle_id', c.circle).eq('day', day);
  if (error) return null;
  const byId = new Map(c.members.map((m) => [m.user_id, m]));
  return (data ?? [])
    .sort((a, b) => a.moves - b.moves || Date.parse(a.updated_at) - Date.parse(b.updated_at))
    .flatMap((r) => { const member = byId.get(r.user_id); return member ? [{ member, moves: r.moves }] : []; });
}

export type Challenge = { msg: number; from: Member; thread: string; level: Puzzle; moves: number };
/** Challenges friends sent me (privately or to the group) in the last two weeks that I haven't played yet. */
export async function myChallenges(): Promise<Challenge[]> {
  const c = getCloud();
  if (!c.circle || !c.me) return [];
  const friends = c.members.filter((m) => m.user_id !== c.me);
  const byId = new Map(friends.map((m) => [m.user_id, m]));
  const threads = ['group', ...(c.privateChats ? friends.map((m) => m.user_id) : [])];
  const since = Date.now() - 14 * 86_400_000;
  const lists = await Promise.all(threads.map(async (t) => (await loadChat(t)).map((m) => ({ m, t }))));
  return lists.flat().flatMap(({ m, t }) => {
    const ch = readChallenge(m.text), from = byId.get(m.user_id);
    return ch && from && !challengeDone(m.id) && Date.parse(m.created_at) > since ? [{ msg: m.id, from, thread: t, level: ch.level, moves: ch.moves }] : [];
  }).sort((a, b) => b.msg - a.msg);
}

// ---------- the leaderboard (decision 77) ----------
/** Shares my total stars and levels finished with the circle (after a new best, and when the board opens). */
export async function submitProgress(stars: number, levels: number) {
  const c = getCloud();
  if (!supabase || !c.circle || !c.me) return;
  await supabase.from('wrap_progress').upsert({ user_id: c.me, circle_id: c.circle, stars, levels, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
}

export type StarRow = { member: Member; stars: number; levels: number };
/** The circle by total stars (then levels); null when the server has no table for it yet (006_wrap_board.sql). */
export async function starsBoard(): Promise<StarRow[] | null> {
  const c = getCloud();
  if (!supabase || !c.circle) return [];
  const { data, error } = await supabase.from('wrap_progress').select('user_id, stars, levels').eq('circle_id', c.circle);
  if (error) return null;
  const byId = new Map(c.members.map((m) => [m.user_id, m]));
  return (data ?? []).flatMap((r) => { const member = byId.get(r.user_id); return member ? [{ member, stars: r.stars, levels: r.levels }] : []; })
    .sort((a, b) => b.stars - a.stars || b.levels - a.levels);
}

export type WinRow = { member: Member; wins: number; played: number };
/** This week's Daily gifts: who had the fewest moves each day (the earlier finish breaks a tie). */
export async function dailyWins(monday: string): Promise<WinRow[] | null> {
  const c = getCloud();
  if (!supabase || !c.circle) return [];
  const { data, error } = await supabase.from('wrap_daily').select('user_id, day, moves, updated_at').eq('circle_id', c.circle).gte('day', monday);
  if (error) return null;
  const best = new Map<string, { user_id: string; moves: number; at: number }>();
  const played = new Map<string, number>();
  for (const r of data ?? []) {
    played.set(r.user_id, (played.get(r.user_id) ?? 0) + 1);
    const b = best.get(r.day), at = Date.parse(r.updated_at);
    if (!b || r.moves < b.moves || (r.moves === b.moves && at < b.at)) best.set(r.day, { user_id: r.user_id, moves: r.moves, at });
  }
  const wins = new Map<string, number>();
  for (const b of best.values()) wins.set(b.user_id, (wins.get(b.user_id) ?? 0) + 1);
  const byId = new Map(c.members.map((m) => [m.user_id, m]));
  return [...played.keys()].flatMap((id) => { const member = byId.get(id); return member ? [{ member, wins: wins.get(id) ?? 0, played: played.get(id) ?? 0 }] : []; })
    .sort((a, b) => b.wins - a.wins || b.played - a.played);
}
