-- Read receipts (double ticks): when each person last read each chat. `peer` is 'group' for the group chat, or the
-- friend's user id for a private chat (from the reader's side). A message shows two ticks once the friend (or, in the
-- group chat, everyone else) has read up to it.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
create table if not exists public.chat_reads (
  user_id uuid not null references auth.users (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,
  peer text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, peer)
);
create index if not exists chat_reads_circle on public.chat_reads (circle_id);
alter table public.chat_reads enable row level security;
drop policy if exists "see circle reads" on public.chat_reads;
create policy "see circle reads" on public.chat_reads for select using (circle_id = public.my_circle());
drop policy if exists "mark my reads" on public.chat_reads;
create policy "mark my reads" on public.chat_reads for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "update my reads" on public.chat_reads;
create policy "update my reads" on public.chat_reads for update using (user_id = auth.uid()) with check (user_id = auth.uid() and circle_id = public.my_circle());

do $$ begin alter publication supabase_realtime add table public.chat_reads; exception when duplicate_object then null; end $$;
alter table public.chat_reads replica identity full;
