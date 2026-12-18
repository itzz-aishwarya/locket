// The circle on the server (M5–M6): sign-in, joining, profiles, garden sync, friends, leaderboard and chat.
// Everything degrades gracefully: without the server the game keeps working on the device.
import { useEffect, useState } from 'preact/hooks';
import type { Look } from '../avatar/catalog';
import { play } from '../lib/sound';
import { supabase } from '../lib/supabase';
import { type Game, getGame, onGame, setGame, weekKey, withCurrentTimes } from './game';
import { getOptions } from './options';
import { getProfile, onProfile, type Profile, saveProfile } from './profile';

export type Member = { user_id: string; name: string; look: Look; joined_at: string };
export type Cloud = {
  status: 'offline' | 'connecting' | 'ready' | 'error' | 'needs-invite'; // needs-invite: the circle exists and this phone has no link
  error?: string;
  me?: string; // my user id
  circle?: string;
  owner?: boolean;
  invite?: string; // the circle's invite code (shown to the owner)
  joinError?: string; // why opening an invite link didn't get this phone into the circle (shown until it works)
  members: Member[];
  latest: Record<string, number>; // per chat ('group' or a friend's id): when someone else last wrote
  unread: Record<string, number>; // per chat: how many messages from others I haven't read
  incoming?: Incoming; // the newest message from someone else (the app shows a banner for it)
  online: string[]; // friends with Locket open right now (realtime presence)
  privateChats: boolean; // false until supabase/migrations/003_v2.sql has run (private chats and photos)
};

export type Incoming = { thread: Thread; by: string; from: string; text: string; at: number };
let cloud: Cloud = { status: 'offline', members: [], latest: {}, unread: {}, online: [], privateChats: true };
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
// The link stays in the address (and in this browser's storage) until the phone has joined, so the code
// survives a reload, "Open in Safari" from a chat app, or adding the page to the Home Screen.
const fromUrl = new URLSearchParams(location.search).get('join');
if (fromUrl) { try { localStorage.setItem(JOIN_KEY, fromUrl); } catch { /* ignore */ } }
export const pendingInvite = () => { try { return fromUrl ?? localStorage.getItem(JOIN_KEY); } catch { return fromUrl; } };
function inviteUsed() {
  try { localStorage.removeItem(JOIN_KEY); } catch { /* ignore */ }
  if (location.search.includes('join=')) history.replaceState(null, '', location.pathname);
}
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
    inviteUsed();
    await loadCircle(row.circle_id);
    // The server copy of my profile wins on a new phone; otherwise the phone's wins, and the circle gets it
    // (so someone added to the circle by hand shows their own name and look straight away)
    const mine = getProfile();
    if (!mine) saveProfile({ name: row.name, look: row.look as Look });
    else if (mine.name !== row.name || JSON.stringify(mine.look) !== JSON.stringify(row.look)) {
      void supabase.from('members').update({ name: mine.name, look: mine.look }).eq('user_id', me).then(refreshMembers);
    }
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
  if (res.error) {
    if (/invite needed/.test(res.error.message)) set({ status: 'needs-invite', error: undefined });
    else {
      const why = /invite not found/.test(res.error.message) ? 'That invite link doesn’t work any more. Ask for a new one.'
        : /full/.test(res.error.message) ? 'The circle is full right now. Ask the friend who invited you to make room, then tap Try again.'
        : `Couldn’t join the circle: ${res.error.message}`;
      set({ status: 'error', error: why, joinError: code ? why : undefined });
    }
    return;
  }
  set({ joinError: undefined });
  inviteUsed();
  const { data: row } = await supabase.from('members').select('circle_id').eq('user_id', cloud.me).single();
  await loadCircle(row!.circle_id);
  await pushGarden();
}

/** After the first run: join (with the invite link) or start the circle, if the phone isn't in one yet. */
export async function ensureCircle() {
  const prof = getProfile();
  if (prof && cloud.me && !cloud.circle) await enterCircle(prof);
}

/** Tries the invite again (after the circle has made room, say). */
export async function retryJoin() {
  if (!cloud.me) { await connect(); return; }
  await ensureCircle();
}

async function loadCircle(circleId: string) {
  const { data: c } = await supabase!.from('circles').select('owner, invite_code').eq('id', circleId).single();
  set({ circle: circleId, owner: c?.owner === cloud.me, invite: c?.owner === cloud.me ? c?.invite_code : undefined, status: 'ready' });
  await refreshMembers();
  watchUnread();
  watchOnline();
}

// ---------- who's online: each open app is present on the circle's channel while it's on screen ----------
let onlineChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
function watchOnline() {
  if (!supabase || !cloud.circle || !cloud.me || onlineChannel) return;
  const ch = onlineChannel = supabase.channel(`online-${cloud.circle}`, { config: { presence: { key: cloud.me } } });
  const here = () => {
    if (document.visibilityState !== 'visible') return void ch.untrack();
    void ch.track({ at: Date.now() });
    announce();
  };
  let synced = false;
  ch.on('presence', { event: 'sync' }, () => {
    const now = Object.keys(ch.presenceState()).filter((id) => id !== cloud.me);
    // a friend who just arrived: a banner "<name> is online" (not for those already here when you opened the app)
    if (synced) for (const id of now) if (!cloud.online.includes(id)) cameOnline(id);
    synced = true;
    set({ online: now });
  });
  ch.subscribe((st) => { if (st === 'SUBSCRIBED') here(); });
  document.addEventListener('visibilitychange', here);
}
const greeted: Record<string, number> = {};
function cameOnline(id: string) {
  const m = cloud.members.find((x) => x.user_id === id);
  if (!m || Date.now() - (greeted[id] ?? 0) < 10 * 60_000) return; // once every 10 minutes per friend
  greeted[id] = Date.now();
  set({ incoming: { thread: cloud.privateChats ? id : 'group', by: id, from: m.name, text: 'is online now · tap to say hi', at: Date.now() } });
}
/** Tells the circle's phones you're here ("<name> is online"); the server sends it at most once an hour. */
let announced = 0;
function announce() {
  if (!supabase || Date.now() - announced < 15 * 60_000) return;
  announced = Date.now();
  void supabase.functions.invoke('notify', { body: { online: true } }).catch(() => {});
}
export const isOnline = (c: Cloud, id: string) => c.online.includes(id);

// ---------- unread counts, per chat, and the alert for a new message ----------
let unreadChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
let viewing: Thread | null = null; // the chat open on screen (its messages are read as they arrive)
/** The Chat screen says which chat is open (null when none). */
export const setViewing = (t: Thread | null) => { viewing = t; if (t) markChatSeen(t); };
/** The red number on the app's icon (Home Screen apps that support it). */
const iconBadge = (n: number) => {
  const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  void (n ? nav.setAppBadge?.(n) : nav.clearAppBadge?.())?.catch(() => {});
};
export const unreadTotal = (c: Cloud) => Object.values(c.unread).reduce((a, b) => a + b, 0);
const setUnread = (unread: Record<string, number>) => { set({ unread }); iconBadge(unreadTotal(cloud)); };

async function watchUnread() {
  if (!supabase || !cloud.circle || unreadChannel) return;
  const threads = await chatThreads();
  const latest: Record<string, number> = {}, unread: Record<string, number> = {};
  for (const [t, v] of Object.entries(threads)) { if (v.lastOther) latest[t] = v.lastOther; if (v.unread) unread[t] = v.unread; }
  set({ latest });
  setUnread(unread);
  unreadChannel = supabase
    .channel(`unread-${cloud.circle}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `circle_id=eq.${cloud.circle}` }, (p) => {
      const m = p.new as { user_id: string; to_user: string | null; text: string; photo: string | null; created_at: string };
      if (m.user_id === cloud.me || (m.to_user && m.to_user !== cloud.me)) return;
      const t = threadOf(m), at = Date.parse(m.created_at);
      set({ latest: { ...cloud.latest, [t]: at } });
      play('message');
      if (viewing === t && !document.hidden) { markChatSeen(t); return; }
      setUnread({ ...cloud.unread, [t]: (cloud.unread[t] ?? 0) + 1 });
      const from = cloud.members.find((x) => x.user_id === m.user_id)?.name ?? 'A friend';
      set({ incoming: { thread: t, by: m.user_id, from, text: m.text.replace(/\s*\[(wrap|race|coop|join):[\w-]+:[\w-]+\]\s*$/, '') || (m.photo ? 'Sent a photo' : ''), at: Date.now() } });
    })
    .subscribe();
}

// ---------- moving to a new phone ----------
/** On the old phone: a code (valid one day) to enter on the new phone. */
export async function makeTransferCode(): Promise<string | null> {
  if (!supabase || !cloud.circle) return null;
  const { data, error } = await supabase.rpc('make_transfer_code');
  return error ? null : (data as string);
}

/** On the new phone: take over your place in the circle, your look and your garden. Returns an error message, or null. */
export async function claimTransfer(code: string): Promise<string | null> {
  if (!supabase || !cloud.me) return 'Can’t reach the circle right now. Try again in a moment.';
  const { data, error } = await supabase.rpc('claim_transfer', { p_code: code });
  if (error) return /not found/.test(error.message) ? 'That code didn’t work. Codes last one day; make a new one on your old phone.' : error.message;
  inviteUsed();
  const { data: row } = await supabase.from('members').select('name, look').eq('user_id', cloud.me).single();
  if (row) saveProfile({ name: row.name, look: row.look as Look });
  await loadCircle(data as string);
  const { data: g } = await supabase.from('gardens').select('state').eq('user_id', cloud.me).maybeSingle();
  if (g?.state) setGame({ ...getGame(), ...(g.state as Game) }, true);
  return null;
}

export async function refreshMembers() {
  if (!supabase || !cloud.circle) return;
  const { data } = await supabase.from('members').select('user_id, name, look, joined_at').eq('circle_id', cloud.circle).order('joined_at');
  if (data && JSON.stringify(data) !== JSON.stringify(cloud.members)) set({ members: data as Member[] });
}
// Friends' new looks and names: check every 15 s while the app is open, and when you come back to it
// (the locket, chat and leaderboard also check when they open).
setInterval(() => { if (document.visibilityState === 'visible') void refreshMembers(); }, 15_000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refreshMembers(); });

// ---------- my profile and garden ----------
onProfile((p) => {
  if (!p || !supabase || !cloud.circle || !cloud.me) return;
  void supabase.from('members').update({ name: p.name, look: p.look }).eq('user_id', cloud.me).then(refreshMembers);
});

let pushTimer = 0;
onGame(() => { clearTimeout(pushTimer); pushTimer = window.setTimeout(() => void pushGarden(), 1500); });
// Leaving the app saves; coming back picks up a newer copy saved elsewhere (another phone, or a fix on the server).
document.addEventListener('visibilitychange', () => { void (document.visibilityState === 'hidden' ? pushGarden() : pullGarden()); });

export async function pushGarden() {
  if (!supabase || !cloud.circle || !cloud.me) return;
  // Never save over a newer copy: take that one instead.
  const { data: remote } = await supabase.from('gardens').select('updated:state->updatedAt').eq('user_id', cloud.me).maybeSingle();
  if (remote && Number(remote.updated ?? 0) > (getGame().updatedAt ?? 0)) { await pullGarden(); return; }
  await supabase.from('gardens').upsert({ user_id: cloud.me, circle_id: cloud.circle, state: getGame(), updated_at: new Date().toISOString() });
  await updateNextReady();
}

// ---------- plant-ready alerts (decision 54) ----------
// The phone keeps a push subscription on the server with the time its next crop is ready;
// the "notify" Edge Function sends the notification (supabase/functions/notify).
const VAPID_PUBLIC_KEY = 'BENE9CryK5fVrCOI0zhVNcBH4cKfLTsUsrWu_k2_gmOWW4kL0D29na9KQCXdgLm6RXGvJ4CqWmGBKyUqsqUABt8';
const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const alertsSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Turn alerts on or off for this phone. Must be called from a tap (the permission prompt needs one). Returns a message when it can't. */
export async function setAlerts(on: boolean): Promise<string | null> {
  if (!on) {
    const reg = await navigator.serviceWorker?.getRegistration();
    await (await reg?.pushManager.getSubscription())?.unsubscribe();
    if (supabase && cloud.me) await supabase.from('push_subs').delete().eq('user_id', cloud.me);
    return null;
  }
  if (!alertsSupported()) return /iPhone|iPad/.test(navigator.userAgent) ? 'To get alerts on iPhone, add Locket to your Home Screen and open it from there.' : 'This browser can’t show notifications.';
  if ((await Notification.requestPermission()) !== 'granted') return 'Notifications are blocked. Allow them for Locket in your phone’s settings.';
  if (!supabase || !cloud.me) return 'Can’t reach the circle right now. Alerts will start once it connects.';
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC_KEY) }));
  const { error } = await supabase.from('push_subs').upsert({ user_id: cloud.me, subscription: sub.toJSON(), next_ready: nextReady() });
  return error ? error.message : null;
}

const nextReady = () => {
  const now = Date.now();
  const times = getGame().plots.filter((p) => p && p.readyAt > now).map((p) => p!.readyAt);
  return times.length ? new Date(Math.min(...times)).toISOString() : null;
};
async function updateNextReady() {
  if (!supabase || !cloud.me || !getOptions().alerts || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  await supabase.from('push_subs').update({ next_ready: nextReady() }).eq('user_id', cloud.me);
}

/** On a new phone (or after playing elsewhere) the newer garden wins. */
async function pullGarden() {
  if (!supabase || !cloud.me || !cloud.circle) return;
  const { data } = await supabase.from('gardens').select('state').eq('user_id', cloud.me).maybeSingle();
  const remote = data?.state as Game | undefined;
  if (remote && (remote.updatedAt ?? 0) > (getGame().updatedAt ?? 0)) setGame({ ...getGame(), ...remote }, true);
  else await pushGarden();
}

export async function friendGarden(userId: string): Promise<Game | null> {
  if (!supabase) return null;
  const { data } = await supabase.from('gardens').select('state').eq('user_id', userId).maybeSingle();
  return data?.state ? withCurrentTimes({ ...getGame(), ...(data.state as Game) }) : null;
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

// ---------- chat: the group chat and private chats (decisions 19, 53, 63) ----------
export type Reaction = 'heart' | 'star' | 'laugh' | 'flower';
/** 'group' or the friend's user id. */
export type Thread = string;
export type ChatMessage = { id: number; user_id: string; to_user: string | null; text: string; photo: string | null; created_at: string; reactions: { user_id: string; kind: Reaction }[] };
type Row = Omit<ChatMessage, 'reactions'>;
/** Which chat a message belongs to, from my side. */
export const threadOf = (m: { user_id: string; to_user: string | null }): Thread => (m.to_user === null || m.to_user === undefined ? 'group' : m.user_id === cloud.me ? m.to_user : m.user_id);
const V2_COLS = 'id, user_id, to_user, text, photo, created_at';
const V1_COLS = 'id, user_id, text, created_at';
const noV2 = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42703' || /to_user|photo/.test(e.message ?? ''));

export async function loadChat(thread: Thread = 'group'): Promise<ChatMessage[]> {
  if (!supabase || !cloud.circle || !cloud.me) return [];
  let rows: Row[] = [];
  let q = supabase.from('messages').select(V2_COLS).eq('circle_id', cloud.circle);
  q = thread === 'group' ? q.is('to_user', null) : q.or(`and(user_id.eq.${cloud.me},to_user.eq.${thread}),and(user_id.eq.${thread},to_user.eq.${cloud.me})`);
  const res = await q.order('created_at', { ascending: false }).limit(80);
  if (noV2(res.error)) {
    // The server hasn't got private chats yet (003_v2.sql): the group chat as before.
    if (cloud.privateChats) set({ privateChats: false });
    if (thread !== 'group') return [];
    const old = await supabase.from('messages').select(V1_COLS).eq('circle_id', cloud.circle).order('created_at', { ascending: false }).limit(80);
    rows = ((old.data ?? []) as Omit<Row, 'to_user' | 'photo'>[]).map((m) => ({ ...m, to_user: null, photo: null }));
  } else rows = (res.data ?? []) as Row[];
  const ids = rows.map((m) => m.id);
  const { data: reacts } = ids.length ? await supabase.from('reactions').select('message_id, user_id, kind').in('message_id', ids) : { data: [] };
  return rows.reverse().map((m) => ({ ...m, reactions: (reacts ?? []).filter((r) => r.message_id === m.id).map((r) => ({ user_id: r.user_id, kind: r.kind as Reaction })) }));
}

/** The newest message in every chat I can see, for the chat list (and when someone else last wrote, for unread dots). */
export async function chatThreads(): Promise<Record<Thread, { last: Row; lastOther: number; unread: number }>> {
  const out: Record<Thread, { last: Row; lastOther: number; unread: number }> = {};
  if (!supabase || !cloud.circle) return out;
  let res = await supabase.from('messages').select(V2_COLS).eq('circle_id', cloud.circle).order('created_at', { ascending: false }).limit(300);
  if (noV2(res.error)) {
    if (cloud.privateChats) set({ privateChats: false });
    res = (await supabase.from('messages').select(V1_COLS).eq('circle_id', cloud.circle).order('created_at', { ascending: false }).limit(300)) as typeof res;
  }
  for (const m of (res.data ?? []) as Row[]) {
    const t = threadOf({ user_id: m.user_id, to_user: m.to_user ?? null });
    out[t] ??= { last: { ...m, to_user: m.to_user ?? null, photo: m.photo ?? null }, lastOther: 0, unread: 0 };
    if (m.user_id !== cloud.me && !out[t].lastOther) out[t].lastOther = Date.parse(m.created_at);
    if (m.user_id !== cloud.me && Date.parse(m.created_at) > chatSeenAt(t)) out[t].unread++;
  }
  return out;
}

export function watchChat(onChange: () => void) {
  if (!supabase || !cloud.circle) return () => {};
  const ch = supabase
    .channel(`chat-${cloud.circle}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `circle_id=eq.${cloud.circle}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions', filter: `circle_id=eq.${cloud.circle}` }, onChange)
    .subscribe();
  return () => void supabase!.removeChannel(ch);
}

/** Sends a message; true once the server has it. */
export async function sendMessage(text: string, thread: Thread = 'group', photo: string | null = null) {
  if (!supabase || !cloud.circle || !cloud.me) return false;
  const row: Record<string, unknown> = { circle_id: cloud.circle, user_id: cloud.me, text: text.slice(0, 300) };
  if (cloud.privateChats) { row.to_user = thread === 'group' ? null : thread; row.photo = photo; }
  const { error } = await supabase.from('messages').insert(row);
  return !error;
}

export async function toggleReaction(m: ChatMessage, kind: Reaction) {
  if (!supabase || !cloud.circle || !cloud.me) return;
  const mine = m.reactions.some((r) => r.user_id === cloud.me && r.kind === kind);
  if (mine) await supabase.from('reactions').delete().match({ message_id: m.id, user_id: cloud.me, kind });
  else await supabase.from('reactions').insert({ message_id: m.id, user_id: cloud.me, kind, circle_id: cloud.circle });
}

// When I last read each chat, for the unread dots (this phone only).
const SEEN_KEY = 'locket.chatSeen.v2';
const seenAll = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}'); } catch { return {}; } };
export const chatSeenAt = (thread: Thread = 'group') => seenAll()[thread] ?? Number((() => { try { return localStorage.getItem('locket.chatSeen') ?? 0; } catch { return 0; } })());
export const markChatSeen = (thread: Thread = 'group') => {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify({ ...seenAll(), [thread]: Date.now() })); } catch { /* ignore */ }
  markRead(thread);
  if (cloud.unread[thread]) { const { [thread]: _, ...rest } = cloud.unread; setUnread(rest); } else set({});
};
export const isUnread = (c: Cloud, thread: Thread) => (c.unread[thread] ?? 0) > 0 || (c.latest[thread] ?? 0) > chatSeenAt(thread);
export const anyUnread = (c: Cloud) => Object.keys(c.latest).some((t) => isUnread(c, t));

// ---------- photos (decisions 62, 63): shrunk on the phone, kept in the circle's private bucket ----------
/** Makes a JPEG no bigger than 1080 px on its longest side. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that photo'))), 'image/jpeg', 0.82));
}
/** Uploads a photo for a chat (or the polaroid board when thread is 'board'). Returns its path, or an error message. */
export async function uploadPhoto(file: File, thread: Thread | 'board' = 'group'): Promise<{ path?: string; error?: string }> {
  if (!supabase || !cloud.circle || !cloud.me) return { error: 'Can’t reach your circle right now.' };
  try {
    const blob = await shrink(file);
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`;
    const folder = thread === 'group' || thread === 'board' ? cloud.me : `dm/${[cloud.me, thread].sort().join('_')}`;
    const path = `${cloud.circle}/${folder}/${id}`;
    const { error } = await supabase.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
    return error ? { error: /not found|bucket/i.test(error.message) ? 'Photos aren’t set up on the server yet.' : error.message } : { path };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
const urls = new Map<string, { url: string; until: number }>();
/** A short-lived link to show a photo (only people allowed to see it can get one). */
export async function photoUrl(path: string): Promise<string | null> {
  const hit = urls.get(path);
  if (hit && hit.until > Date.now()) return hit.url;
  if (!supabase) return null;
  const { data } = await supabase.storage.from('photos').createSignedUrl(path, 3600);
  if (!data?.signedUrl) return null;
  urls.set(path, { url: data.signedUrl, until: Date.now() + 3_300_000 });
  return data.signedUrl;
}

// ---------- read receipts (double ticks; 008_read_receipts.sql) ----------
// When each person last read each chat: `peer` is 'group', or the friend's id for a private chat (from the reader's side).
export type Reads = Record<string, Record<string, number>>; // reader → peer → when
const readTimers: Record<string, number> = {};
/** Tells the circle I've read this chat up to now (a moment after the last call, so a burst of messages writes once). */
function markRead(thread: Thread) {
  if (!supabase || !cloud.circle || !cloud.me) return;
  clearTimeout(readTimers[thread]);
  readTimers[thread] = window.setTimeout(() => {
    void supabase!.from('chat_reads').upsert({ user_id: cloud.me, circle_id: cloud.circle, peer: thread, read_at: new Date().toISOString() }, { onConflict: 'user_id,peer' });
  }, 800);
}
export async function loadReads(): Promise<Reads> {
  if (!supabase || !cloud.circle) return {};
  const { data } = await supabase.from('chat_reads').select('user_id, peer, read_at').eq('circle_id', cloud.circle);
  const out: Reads = {};
  for (const r of data ?? []) (out[r.user_id] ??= {})[r.peer] = Date.parse(r.read_at);
  return out;
}
export function watchReads(onChange: () => void) {
  if (!supabase || !cloud.circle) return () => {};
  const ch = supabase.channel(`reads-${cloud.circle}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_reads', filter: `circle_id=eq.${cloud.circle}` }, onChange)
    .subscribe();
  return () => void supabase!.removeChannel(ch);
}
/** Has my message been seen? A private chat: by that friend. The group chat: by everyone else in the circle. */
export function seenBy(reads: Reads, thread: Thread, createdAt: string) {
  const at = Date.parse(createdAt), me = cloud.me;
  if (thread !== 'group') return (reads[thread]?.[me ?? ''] ?? 0) >= at;
  const others = cloud.members.filter((m) => m.user_id !== me);
  return others.length > 0 && others.every((m) => (reads[m.user_id]?.group ?? 0) >= at);
}
