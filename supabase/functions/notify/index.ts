// Locket "notify" Edge Function: sends a plant-ready notification to each phone whose next crop is ready.
// Deploy in the Supabase dashboard: Edge Functions → Deploy a new function → Via editor → name it "notify",
// paste this file, and turn OFF "Verify JWT" (the cron job calls it without a key; it only sends what is due).
// Secrets (Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (from your .env).
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

webpush.setVapidDetails('mailto:ishwaryabose4@gmail.com', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve(async () => {
  const now = new Date().toISOString();
  const { data: due, error } = await db.from('push_subs').select('user_id, subscription, next_ready, notified_for').lte('next_ready', now);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  for (const row of due ?? []) {
    if (row.notified_for === row.next_ready) continue; // already told them about this crop
    try {
      await webpush.sendNotification(row.subscription, JSON.stringify({ title: 'Locket', body: 'Your plants are ready to harvest 🌷' }));
      sent++;
    } catch (e) {
      // 404/410: the phone unsubscribed or the app was removed. Forget it.
      if ((e as { statusCode?: number }).statusCode === 404 || (e as { statusCode?: number }).statusCode === 410) {
        await db.from('push_subs').delete().eq('user_id', row.user_id);
        continue;
      }
    }
    await db.from('push_subs').update({ notified_for: row.next_ready }).eq('user_id', row.user_id);
  }
  return Response.json({ due: due?.length ?? 0, sent });
});
