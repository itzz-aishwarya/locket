-- "Pavithra is online" notifications: when a friend opens Locket, the others get a notification — at most once an hour
-- per friend, so opening the app again and again doesn't flood anyone. This table remembers when each one was last sent;
-- only the "notify" Edge Function uses it (no policies: the app itself can't read or change it).
-- Before running: redeploy supabase/functions/notify/index.ts (it now sends these too).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
create table if not exists public.online_alerts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_sent timestamptz not null default now()
);
alter table public.online_alerts enable row level security;
