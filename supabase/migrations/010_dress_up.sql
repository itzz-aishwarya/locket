-- Dress-Up Day: each day the circle styles the same theme (a copy of their look, one entry per person per day) and votes
-- for a favourite (one vote per person per day, never for yourself). Yesterday's most-voted look wins the crown.
-- Your entry can be replaced until you vote (so nobody restyles after seeing the others); your vote can be changed.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
create table if not exists public.dress_entries (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  look jsonb not null check (jsonb_typeof(look) = 'object' and pg_column_size(look) < 2000),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists dress_entries_circle_day on public.dress_entries (circle_id, day);

create table if not exists public.dress_votes (
  circle_id uuid not null references public.circles (id) on delete cascade,
  voter uuid not null references auth.users (id) on delete cascade,
  day date not null,
  target uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (voter, day),
  check (voter <> target)
);
create index if not exists dress_votes_circle_day on public.dress_votes (circle_id, day);

alter table public.dress_entries enable row level security;
alter table public.dress_votes enable row level security;

-- Entries: the circle sees them; you post and replace your own, for about today (phones' days differ from the server's
-- by a few hours), and not once you've voted that day.
drop policy if exists "see circle looks" on public.dress_entries;
create policy "see circle looks" on public.dress_entries for select using (circle_id = public.my_circle());
drop policy if exists "enter my look" on public.dress_entries;
create policy "enter my look" on public.dress_entries for insert with check (
  user_id = auth.uid() and circle_id = public.my_circle()
  and day between current_date - 1 and current_date + 1
  and not exists (select 1 from public.dress_votes v where v.voter = auth.uid() and v.day = dress_entries.day)
);
drop policy if exists "restyle my look" on public.dress_entries;
create policy "restyle my look" on public.dress_entries for update using (user_id = auth.uid()) with check (
  user_id = auth.uid() and circle_id = public.my_circle()
  and day between current_date - 1 and current_date + 1
  and not exists (select 1 from public.dress_votes v where v.voter = auth.uid() and v.day = dress_entries.day)
);

-- Votes: the circle sees them (the app hides names until you've voted); you cast, change or take back your own,
-- only for an entry in your circle on that day.
drop policy if exists "see circle votes" on public.dress_votes;
create policy "see circle votes" on public.dress_votes for select using (circle_id = public.my_circle());
drop policy if exists "cast my vote" on public.dress_votes;
create policy "cast my vote" on public.dress_votes for insert with check (
  voter = auth.uid() and circle_id = public.my_circle()
  and day between current_date - 1 and current_date + 1
  and exists (select 1 from public.dress_entries e where e.user_id = dress_votes.target and e.day = dress_votes.day and e.circle_id = dress_votes.circle_id)
);
drop policy if exists "change my vote" on public.dress_votes;
create policy "change my vote" on public.dress_votes for update using (voter = auth.uid()) with check (
  voter = auth.uid() and circle_id = public.my_circle()
  and day between current_date - 1 and current_date + 1
  and exists (select 1 from public.dress_entries e where e.user_id = dress_votes.target and e.day = dress_votes.day and e.circle_id = dress_votes.circle_id)
);
drop policy if exists "take back my vote" on public.dress_votes;
create policy "take back my vote" on public.dress_votes for delete using (voter = auth.uid());

-- Live updates: new entries and votes show up on everyone's phone.
do $$ begin alter publication supabase_realtime add table public.dress_entries; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.dress_votes; exception when duplicate_object then null; end $$;
