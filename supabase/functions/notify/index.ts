// Locket "notify" Edge Function. Called two ways:
//  - every 5 minutes by the cron job (empty body): a plant-ready notification to each phone whose next crop is ready;
//  - by the new-message trigger (005_chat_alerts.sql) with { message_id }: a chat alert to the friends it's for;
//  - by the app with { online: true } when you open Locket: "<name> is online" to your circle, at most once an hour
//    per person (007_online_alerts.sql). It's signed with your login, so it can only announce you.
// Deploy in the Supabase dashboard: Edge Functions → Deploy a new function → Via editor → name it "notify",
// paste this file, and turn OFF "Verify JWT" (the cron job calls it without a key; it only sends what is due).
// Secrets (Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (from your .env).
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

// Checked on each call so a missing or mistyped secret shows up in the response instead of crashing the function.
function setup(): string | null {
  const pub = Deno.env.get('VAPID_PUBLIC_KEY')?.trim(), priv = Deno.env.get('VAPID_PRIVATE_KEY')?.trim();
  if (!pub || !priv) return `missing secret: ${!pub ? 'VAPID_PUBLIC_KEY ' : ''}${!priv ? 'VAPID_PRIVATE_KEY' : ''}`;
  try { webpush.setVapidDetails('mailto:ishwaryabose4@gmail.com', pub, priv); return null; } catch (e) { return `bad VAPID secret: ${(e as Error).message}`; }
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

// 404/410: the phone unsubscribed or the app was removed. Forget it.
const gone = (e: unknown) => [404, 410].includes((e as { statusCode?: number }).statusCode ?? 0);

/** A chat alert for one new message: to everyone else in the circle (group chat) or to the one friend (private chat). */
async function chatAlert(id: number) {
  const { data: m } = await db.from('messages').select('id, circle_id, user_id, to_user, text, photo, created_at').eq('id', id).maybeSingle();
  if (!m || Date.now() - Date.parse(m.created_at) > 120_000) return Response.json({ sent: 0 }); // only fresh messages
  const { data: members } = await db.from('members').select('user_id, name').eq('circle_id', m.circle_id);
  const from = members?.find((x) => x.user_id === m.user_id)?.name ?? 'A friend';
  const to = m.to_user ? [m.to_user] : (members ?? []).map((x) => x.user_id).filter((u) => u !== m.user_id);
  if (!to.length) return Response.json({ sent: 0 });
  const { data: subs } = await db.from('push_subs').select('user_id, subscription').in('user_id', to);
  const text = (m.text as string).replace(/\s*\[(wrap|race|coop|join):[\w-]+:[\w-]+\]\s*$/, '') || (m.photo ? '📷 Sent a photo' : '');
  const thread = m.to_user ? m.user_id : 'group';
  const msg = { title: m.to_user ? from : `${from} · Our circle`, body: text, tag: `chat-${thread}`, open: `chat:${thread}` };
  let sent = 0;
  for (const s of subs ?? []) {
    try { await webpush.sendNotification(s.subscription, JSON.stringify(msg)); sent++; }
    catch (e) { if (gone(e)) await db.from('push_subs').delete().eq('user_id', s.user_id); }
  }
  return Response.json({ sent });
}

const HOUR = 3_600_000;
/** "<name> is online": to everyone else in the circle with alerts on, at most once an hour per person. */
async function onlineAlert(req: Request) {
  const jwt = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const { data: { user } } = await db.auth.getUser(jwt);
  if (!user) return new Response('not signed in', { status: 401 });
  const { data: last } = await db.from('online_alerts').select('last_sent').eq('user_id', user.id).maybeSingle();
  if (last && Date.now() - Date.parse(last.last_sent) < HOUR) return Response.json({ sent: 0, quiet: true });
  await db.from('online_alerts').upsert({ user_id: user.id, last_sent: new Date().toISOString() });
  const { data: me } = await db.from('members').select('circle_id, name').eq('user_id', user.id).maybeSingle();
  if (!me) return Response.json({ sent: 0 });
  const { data: others } = await db.from('members').select('user_id').eq('circle_id', me.circle_id).neq('user_id', user.id);
  const { data: subs } = await db.from('push_subs').select('user_id, subscription').in('user_id', (others ?? []).map((o) => o.user_id));
  const msg = { title: `${me.name} is online`, body: 'Say hi 💌', tag: `online-${user.id}`, open: `chat:${user.id}` };
  let sent = 0;
  for (const s of subs ?? []) {
    try { await webpush.sendNotification(s.subscription, JSON.stringify(msg)); sent++; }
    catch (e) { if (gone(e)) await db.from('push_subs').delete().eq('user_id', s.user_id); }
  }
  return Response.json({ sent });
}

Deno.serve(async (req) => {
  const problem = setup();
  if (problem) return new Response(problem, { status: 500 });
  const body = await req.json().catch(() => ({}));
  if (body?.message_id) return chatAlert(Number(body.message_id));
  if (body?.online) return onlineAlert(req);
  const now = new Date().toISOString();
  const { data: due, error } = await db.from('push_subs').select('user_id, subscription, next_ready, notified_for').lte('next_ready', now);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  for (const row of due ?? []) {
    if (row.notified_for === row.next_ready) continue; // already told them about this crop
    try {
      await webpush.sendNotification(row.subscription, JSON.stringify({ title: 'Locket', body: 'Your plants are ready to harvest 🌷', tag: 'plants-ready' }));
      sent++;
    } catch (e) {
      if (gone(e)) {
        await db.from('push_subs').delete().eq('user_id', row.user_id);
        continue;
      }
    }
    await db.from('push_subs').update({ notified_for: row.next_ready }).eq('user_id', row.user_id);
  }
  return Response.json({ due: due?.length ?? 0, sent });
});
