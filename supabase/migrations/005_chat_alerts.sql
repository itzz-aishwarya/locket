-- Chat alerts: when someone writes, the friends it's for get a notification on their phone (if they turned alerts on).
-- Each new message asks the "notify" Edge Function to send it; the function reads the message itself (only its id is
-- passed), so nobody can make it send anything else.
-- Before running: redeploy supabase/functions/notify/index.ts (it now sends chat alerts as well as plant alerts).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
create extension if not exists pg_net;

create or replace function public.alert_new_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://dkkkvxtqpcfdgafsytht.supabase.co/functions/v1/notify',
    body := jsonb_build_object('message_id', new.id)
  );
  return new;
end $$;

drop trigger if exists alert_new_message on public.messages;
create trigger alert_new_message after insert on public.messages for each row execute function public.alert_new_message();
