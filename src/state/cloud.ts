// The circle on the server (M5–M6): sign-in, joining, profiles, garden sync, friends, leaderboard and chat.
// Everything degrades gracefully: without the server the game keeps working on the device.
import { useEffect, useState } from 'preact/hooks';
import type { Look } from '../avatar/catalog';
import { supabase } from '../lib/supabase';
import { type Game, getGame, onGame, setGame, weekKey } from './game';
import { getProfile, onProfile, type Profile, saveProfile } from './profile';

export type Member = { user_id: string; name: string; look: Look; joined_at: string };
export type Cloud = {
  status: 'offline' | 'connecting' | 'ready' | 'error';
  error?: string;
  me?: string; // my user id
  circle?: string;
  owner?: boolean;
  invite?: string; // the circle's invite code (shown to the owner)
  members: Member[];
};

let cloud: Cloud = { status: 'offline', members: [] };
const listeners = new Set<(c: Cloud) => void>();
const set = (patch: Partial<Cloud>) => { cloud = { ...cloud, ...patch }; listeners.forEach((l) => l(cloud)); };
export const getCloud = () => cloud;
export function useCloud() {
  const [c, setC] = useState(cloud);
  useEffect(() => { setC(cloud); listeners.add(setC); return () => void listeners.delete(setC); }, []);
  return c;
}

// An invite link looks like …/locket/?join=CODE. Remember the code through the first-run screens.
const JOIN_KEY = 'locket.join';
const fromUrl = new URLSearchParams(location.search).get('join');
if (fromUrl) { try { sessionStorage.setItem(JOIN_KEY, fromUrl); } catch { /* ignore */ } history.replaceState(null, '', location.pathname); }
export const pendingInvite = () => { try { return sessionStorage.getItem(JOIN_KEY); } catch { return fromUrl; } };
export const inviteLink = (code: string) => `${location.origin}${import.meta.env.BASE_URL}?join=${code}`;

/** Signs in (anonymously, once per phone) and loads my circle if I am in one. */
export async function connect() {
  if (!supabase) return;
  set({ status: 'connecting' });
  try {
    let { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      session = data.session;
    }
    const me = session!.user.id;
    set({ me });
    const { data: row } = await supabase.from('members').select('circle_id, name, look').eq('user_id', me).maybeSingle();
    if (!row) {
      // Not in a circle yet. A player who already made an avatar on this phone joins (or starts) one now.
      const prof = getProfile();
      if (prof) await enterCircle(prof);
      else set({ status: 'ready' });
      return;
    }
    await loadCircle(row.circle_id);
    // The server copy of my profile wins on a new phone; otherwise keep the phone's.
    if (!getProfile()) saveProfile({ name: row.name, look: row.look as Look });
    await pullGarden();
  } catch (e) {
    set({ status: 'error', error: (e as Error).message });
  }
}

/** Creates the circle (first player) or joins it with the invite code from the link. */
export async function enterCircle(prof: Profile) {
  if (!supabase || !cloud.me) return;
  const code = pendingInvite();
  const res = code
    ? await supabase.rpc('join_circle', { p_code: code, p_name: prof.name, p_look: prof.look })
    : await supabase.rpc('create_circle', { p_name: prof.name, p_look: prof.look });
  if (res.error) { set({ status: 'error', error: res.error.message }); return; }
  try { sessionStorage.removeItem(JOIN_KEY); } catch { /* ignore */ }
  const { data: row } = await supabase.from('members').select('circle_id').eq('user_id', cloud.me).single();
  await loadCircle(row!.circle_id);
  await pushGarden();
}

/** After the first run: join (with the invite link) or start the circle, if the phone isn't in one yet. */
export async function ensureCircle() {
  const prof = getProfile();
  if (prof && cloud.me && !cloud.circle) await enterCircle(prof);
}

async function loadCircle(circleId: string) {
  const { data: c } = await supabase!.from('circles').select('owner, invite_code').eq('id', circleId).single();
  set({ circle: circleId, owner: c?.owner === cloud.me, invite: c?.owner === cloud.me ? c?.invite_code : undefined, status: 'ready' });
  await refreshMembers();
}

export async function refreshMembers() {
  if (!supabase || !cloud.circle) return;
  const { data } = await supabase.from('members').select('user_id, name, look, joined_at').eq('circle_id', cloud.circle).order('joined_at');
  set({ members: (data ?? []) as Member[] });
}

// ---------- my profile and garden ----------
onProfile((p) => {
  if (!p || !supabase || !cloud.circle || !cloud.me) return;
  void supabase.from('members').update({ name: p.name, look: p.look }).eq('user_id', cloud.me).then(refreshMembers);
});

let pushTimer = 0;
onGame(() => { clearTimeout(pushTimer); pushTimer = window.setTimeout(() => void pushGarden(), 1500); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void pushGarden(); });

export async function pushGarden() {
  if (!supabase || !cloud.circle || !cloud.me) return;
  await supabase.from('gardens').upsert({ user_id: cloud.me, circle_id: cloud.circle, state: getGame(), updated_at: new Date().toISOString() });
}

/** On a new phone (or after playing elsewhere) the newer garden wins. */
async function pullGarden() {
  if (!supabase || !cloud.me) return;
  const { data } = await supabase.from('gardens').select('state').eq('user_id', cloud.me).maybeSingle();
  const remote = data?.state as Game | undefined;
  if (remote && (remote.updatedAt ?? 0) > (getGame().updatedAt ?? 0)) setGame({ ...getGame(), ...remote }, true);
  else await pushGarden();
}

export async function friendGarden(userId: string): Promise<Game | null> {
  if (!supabase) return null;
  const { data } = await supabase.from('gardens').select('state').eq('user_id', userId).maybeSingle();
  return (data?.state as Game) ?? null;
}

// ---------- weekly leaderboard (decision 20) ----------
export type Standing = { member: Member; earned: number; harvests: number };
export async function standings(): Promise<Standing[]> {
  if (!supabase || !cloud.circle) return [];
  const { data } = await supabase.from('gardens').select('user_id, state').eq('circle_id', cloud.circle);
  const byUser = new Map((data ?? []).map((r) => [r.user_id as string, r.state as Game]));
  return cloud.members.map((m) => {
    const w = byUser.get(m.user_id)?.week;
    const current = w && w.key === weekKey();
    return { member: m, earned: current ? w.earned : 0, harvests: current ? w.harvests : 0 };
  });
}

// ---------- group chat (decision 19/53) ----------
export type Reaction = 'heart' | 'star' | 'laugh' | 'flower';
export type ChatMessage = { id: number; user_id: string; text: string; created_at: string; reactions: { user_id: string; kind: Reaction }[] };

export async function loadChat(): Promise<ChatMessage[]> {
  if (!supabase || !cloud.circle) return [];
  const { data: msgs } = await supabase.from('messages').select('id, user_id, text, created_at').eq('circle_id', cloud.circle).order('created_at', { ascending: false }).limit(60);
  const ids = (msgs ?? []).map((m) => m.id);
  const { data: reacts } = ids.length ? await supabase.from('reactions').select('message_id, user_id, kind').in('message_id', ids) : { data: [] };
  return (msgs ?? []).reverse().map((m) => ({ ...(m as Omit<ChatMessage, 'reactions'>), reactions: (reacts ?? []).filter((r) => r.message_id === m.id).map((r) => ({ user_id: r.user_id, kind: r.kind as Reaction })) }));
}

export function watchChat(onChange: () => void) {
  if (!supabase || !cloud.circle) return () => {};
  const ch = supabase
    .channel(`chat-${cloud.circle}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `circle_id=eq.${cloud.circle}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions', filter: `circle_id=eq.${cloud.circle}` }, onChange)
    .subscribe();
  return () => void supabase!.removeChannel(ch);
}

export async function sendMessage(text: string) {
  if (!supabase || !cloud.circle || !cloud.me) return false;
  const { error } = await supabase.from('messages').insert({ circle_id: cloud.circle, user_id: cloud.me, text: text.slice(0, 80) });
  return !error;
}

export async function toggleReaction(m: ChatMessage, kind: Reaction) {
  if (!supabase || !cloud.circle || !cloud.me) return;
  const mine = m.reactions.some((r) => r.user_id === cloud.me && r.kind === kind);
  if (mine) await supabase.from('reactions').delete().match({ message_id: m.id, user_id: cloud.me, kind });
  else await supabase.from('reactions').insert({ message_id: m.id, user_id: cloud.me, kind, circle_id: cloud.circle });
}

// Last time I read the chat, for the unread badge.
const SEEN_KEY = 'locket.chatSeen';
export const chatSeenAt = () => { try { return Number(localStorage.getItem(SEEN_KEY) ?? 0); } catch { return 0; } };
export const markChatSeen = () => { try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch { /* ignore */ } };
