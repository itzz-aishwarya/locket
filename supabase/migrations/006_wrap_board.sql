-- Wrap It Up! leaderboard: each player's total stars and levels finished, for the circle's Stars board.
-- (The Daily gifts board uses wrap_daily from 004_wrap.sql.)
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
create table if not exists public.wrap_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,
  stars int not null default 0 check (stars >= 0),
  levels int not null default 0 check (levels >= 0),
  updated_at timestamptz not null default now()
);
create index if not exists wrap_progress_circle on public.wrap_progress (circle_id);
alter table public.wrap_progress enable row level security;
drop policy if exists "see circle progress" on public.wrap_progress;
create policy "see circle progress" on public.wrap_progress for select using (circle_id = public.my_circle());
drop policy if exists "post my progress" on public.wrap_progress;
create policy "post my progress" on public.wrap_progress for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "update my progress" on public.wrap_progress;
create policy "update my progress" on public.wrap_progress for update using (user_id = auth.uid()) with check (user_id = auth.uid() and circle_id = public.my_circle());
