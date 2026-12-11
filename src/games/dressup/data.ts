// Dress-Up Day on the server (010_dress_up.sql): today's entries and votes, yesterday's result and the Hall of crowns.
// Without the server (or a circle) you can still style and preview; your look for the day is kept on the phone.
import { useEffect, useState } from 'preact/hooks';
import { COLOURS, itemsFor, type Look } from '../../avatar/catalog';
import { supabase } from '../../lib/supabase';
import { getCloud, useCloud } from '../../state/cloud';
import { dayKey, yesterdayKey } from './themes';

export type Entry = { user_id: string; look: Look; updated_at: string };
export type Vote = { voter: string; target: string; day: string };
export type DressData = {
  status: 'offline' | 'loading' | 'ready' | 'missing' | 'error';
  error?: string;
  today: Entry[];
  yesterday: Entry[];
  votes: Vote[]; // every vote of the last year (today's included), for results and the Hall of crowns
};

const EMPTY: DressData = { status: 'offline', today: [], yesterday: [], votes: [] };

/** Never trust a look from the server blindly: clamp every index into the catalogue. */
const idx = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
export function cleanLook(raw: unknown): Look {
  const l = (raw ?? {}) as Record<string, Record<string, unknown> | undefined> & { body?: unknown };
  const body = l.body === 'boy' ? 'boy' : undefined, items = itemsFor(body);
  return {
    ...(body ? { body } : {}),
    skin: { color: idx(l.skin?.color, COLOURS.skin.length) },
    hair: { style: idx(l.hair?.style, items.hair.length), color: idx(l.hair?.color, COLOURS.hair.length) },
    eyes: { style: idx(l.eyes?.style, items.eyes.length), color: idx(l.eyes?.color, COLOURS.eyes.length) },
    outfit: { style: idx(l.outfit?.style, items.outfit.length), color: idx(l.outfit?.color, COLOURS.outfit.length) },
  };
}

const isMissing = (e: { code?: string; message?: string }) => e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message ?? '');

async function fetchAll(): Promise<DressData> {
  const c = getCloud();
  if (!supabase || !c.circle) return EMPTY;
  const today = dayKey(), yday = yesterdayKey();
  const since = new Date(Date.now() - 400 * 86_400_000).toLocaleDateString('en-CA');
  const [e, v] = await Promise.all([
    supabase.from('dress_entries').select('user_id, day, look, updated_at').eq('circle_id', c.circle).in('day', [today, yday]),
    supabase.from('dress_votes').select('voter, target, day').eq('circle_id', c.circle).gte('day', since).limit(5000),
  ]);
  const err = e.error ?? v.error;
  if (err) return { ...EMPTY, status: isMissing(err) ? 'missing' : 'error', error: err.message };
  const rows = (e.data ?? []) as { user_id: string; day: string; look: unknown; updated_at: string }[];
  const pick = (d: string) => rows.filter((r) => r.day === d).map((r) => ({ user_id: r.user_id, look: cleanLook(r.look), updated_at: r.updated_at }));
  return { status: 'ready', today: pick(today), yesterday: pick(yday), votes: (v.data ?? []) as Vote[] };
}

/** The day's data for the circle, kept live (realtime on both tables, plus a refresh when the app comes back). */
export function useDress(day: string): [DressData, () => Promise<void>, (fn: (d: DressData) => DressData) => void] {
  const cloud = useCloud();
  const [data, setData] = useState<DressData>(() => (supabase && getCloud().circle ? { ...EMPTY, status: 'loading' } : EMPTY));
  const reload = async () => setData(await fetchAll());
  useEffect(() => {
    if (!supabase || !cloud.circle) { setData(EMPTY); return; }
    let timer = 0, alive = true;
    const soon = () => { clearTimeout(timer); timer = window.setTimeout(() => { void fetchAll().then((d) => alive && setData(d)); }, 300); };
    soon();
    const ch = supabase.channel(`dress-${cloud.circle}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dress_entries', filter: `circle_id=eq.${cloud.circle}` }, soon)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dress_votes', filter: `circle_id=eq.${cloud.circle}` }, soon)
      .subscribe();
    const back = () => { if (document.visibilityState === 'visible') soon(); };
    document.addEventListener('visibilitychange', back);
    return () => { alive = false; clearTimeout(timer); document.removeEventListener('visibilitychange', back); void supabase!.removeChannel(ch); };
  }, [cloud.circle, day]);
  return [data, reload, (fn) => setData(fn)];
}

/** Sends (or replaces) my entry for today. Returns an error message, or null. */
export async function submitEntry(look: Look): Promise<string | null> {
  const c = getCloud();
  if (!supabase || !c.circle || !c.me) return 'offline';
  const { error } = await supabase.from('dress_entries').upsert({ circle_id: c.circle, user_id: c.me, day: dayKey(), look, updated_at: new Date().toISOString() }, { onConflict: 'user_id,day' });
  if (!error) return null;
  if (isMissing(error)) return 'Dress-Up Day needs a server update (010_dress_up.sql).';
  return /row-level security/i.test(error.message) ? 'Your look is locked once you’ve voted.' : error.message;
}

/** Votes for a friend's entry today (or changes my vote); null target takes my vote back. Returns an error message, or null. */
export async function castVote(target: string | null): Promise<string | null> {
  const c = getCloud();
  if (!supabase || !c.circle || !c.me) return 'offline';
  const day = dayKey();
  const { error } = target
    ? await supabase.from('dress_votes').upsert({ circle_id: c.circle, voter: c.me, day, target, updated_at: new Date().toISOString() }, { onConflict: 'voter,day' })
    : await supabase.from('dress_votes').delete().match({ voter: c.me, day });
  if (!error) return null;
  return isMissing(error) ? 'Dress-Up Day needs a server update (010_dress_up.sql).' : error.message;
}

// ---------- results ----------
/** Votes per entry for a day. */
export function tally(votes: Vote[], day: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of votes) if (v.day === day) out[v.target] = (out[v.target] ?? 0) + 1;
  return out;
}
/** The day's winners: the most votes (ties share the crown); nobody without a vote wins. */
export function winners(votes: Vote[], day: string): { ids: string[]; votes: number } {
  const t = tally(votes, day), top = Math.max(0, ...Object.values(t));
  return { ids: top ? Object.keys(t).filter((id) => t[id] === top) : [], votes: top };
}
/** Hall of crowns: how many finished days each person has won (today doesn't count yet). */
export function crowns(votes: Vote[], today: string): Record<string, number> {
  const days = [...new Set(votes.map((v) => v.day))].filter((d) => d < today);
  const out: Record<string, number> = {};
  for (const d of days) for (const id of winners(votes, d).ids) out[id] = (out[id] ?? 0) + 1;
  return out;
}

// ---------- on the phone: today's styling and (offline) entry ----------
const KEY = 'locket.dressup.v1';
type Local = { day: string; draft?: Look; entry?: Look };
export function readLocal(): Local {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Local | null;
    if (l && l.day === dayKey()) return { day: l.day, draft: l.draft && cleanLook(l.draft), entry: l.entry && cleanLook(l.entry) };
  } catch { /* ignore */ }
  return { day: dayKey() };
}
export function writeLocal(patch: Partial<Local>) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readLocal(), ...patch, day: dayKey() })); } catch { /* private browsing */ }
}

/** A stable shuffle per viewer and day, so the order of entries gives nothing away. */
export function shuffled<T extends { user_id: string }>(list: T[], seed: string): T[] {
  const h = (s: string) => { let x = 2166136261; for (const ch of s) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0; };
  return [...list].sort((a, b) => h(seed + a.user_id) - h(seed + b.user_id));
}
