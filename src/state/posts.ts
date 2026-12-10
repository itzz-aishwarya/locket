// The Heartbeat board (V2-M4, decisions 62–63): polaroids shared with the circle, and their reactions.
// Photos live in the circle's private 'photos' bucket (uploadPhoto in cloud.ts); rows in posts and post_reactions.
import { supabase } from '../lib/supabase';
import { getCloud, type Reaction, uploadPhoto } from './cloud';

export type Post = { id: number; user_id: string; photo: string; caption: string; created_at: string; reactions: { user_id: string; kind: Reaction }[] };
export const CAPTION_MAX = 80;
const COLS = 'id, user_id, photo, caption, created_at';

/** The circle's polaroids, newest first, each with its reactions. */
export async function loadPosts(): Promise<{ posts: Post[]; error?: string }> {
  const { circle } = getCloud();
  if (!supabase || !circle) return { posts: [] };
  const { data, error } = await supabase.from('posts').select(COLS).eq('circle_id', circle).order('created_at', { ascending: false }).limit(60);
  if (error) return { posts: [], error: /posts/.test(error.message) ? 'The polaroid board isn’t set up on the server yet.' : error.message };
  const rows = (data ?? []) as Omit<Post, 'reactions'>[];
  const ids = rows.map((p) => p.id);
  const { data: reacts } = ids.length ? await supabase.from('post_reactions').select('post_id, user_id, kind').in('post_id', ids) : { data: [] };
  return { posts: rows.map((p) => ({ ...p, reactions: (reacts ?? []).filter((r) => r.post_id === p.id).map((r) => ({ user_id: r.user_id as string, kind: r.kind as Reaction })) })) };
}

/** Calls onChange when someone posts, deletes or reacts. Returns the unsubscribe. */
export function watchPosts(onChange: () => void) {
  const { circle } = getCloud();
  if (!supabase || !circle) return () => {};
  const ch = supabase
    .channel(`posts-${circle}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'posts', filter: `circle_id=eq.${circle}` }, onChange)
    // A deleted post only carries its id (posts has no full replica identity), so the circle filter can't match it.
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'posts' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'post_reactions', filter: `circle_id=eq.${circle}` }, onChange)
    .subscribe();
  return () => void supabase!.removeChannel(ch);
}

/** Uploads the photo and pins the polaroid to the board. Returns an error message, or null. */
export async function createPost(file: File, caption: string): Promise<string | null> {
  const { circle, me } = getCloud();
  if (!supabase || !circle || !me) return 'Can’t reach your circle right now.';
  const up = await uploadPhoto(file, 'board');
  if (!up.path) return up.error ?? 'Couldn’t upload that photo.';
  const { error } = await supabase.from('posts').insert({ circle_id: circle, user_id: me, photo: up.path, caption: caption.trim().slice(0, CAPTION_MAX) });
  if (error) {
    await supabase.storage.from('photos').remove([up.path]); // don't leave a stray photo behind
    return error.message;
  }
  return null;
}

/** Takes my polaroid off the board and removes its photo. Returns an error message, or null. */
export async function deletePost(p: Post): Promise<string | null> {
  const { me } = getCloud();
  if (!supabase || !me || p.user_id !== me) return 'Only the person who posted it can delete it.';
  const { error } = await supabase.from('posts').delete().eq('id', p.id);
  if (error) return error.message;
  await supabase.storage.from('photos').remove([p.photo]); // the row is gone either way; a leftover photo is invisible
  return null;
}

/** Adds my reaction to a polaroid, or takes it back (`mine`: whether I had it before the tap). An error message, or null. */
export async function togglePostReaction(p: Post, kind: Reaction, mine: boolean): Promise<string | null> {
  const { circle, me } = getCloud();
  if (!supabase || !circle || !me) return 'Can’t reach your circle right now.';
  const { error } = mine
    ? await supabase.from('post_reactions').delete().match({ post_id: p.id, user_id: me, kind })
    : await supabase.from('post_reactions').insert({ post_id: p.id, user_id: me, kind, circle_id: circle });
  return error && error.code !== '23505' ? error.message : null; // 23505: it was already there
}

/** How long ago, in a polaroid's few characters: now, 5m, 2h, 3d, then the date. */
export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
