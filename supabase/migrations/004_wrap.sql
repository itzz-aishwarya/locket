-- Wrap It Up! (decisions 71–73): the Daily gift's results, one row per player per day (their fewest moves).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
create table if not exists public.wrap_daily (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  moves int not null check (moves > 0 and moves < 10000),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists wrap_daily_circle_day on public.wrap_daily (circle_id, day);
alter table public.wrap_daily enable row level security;
drop policy if exists "see circle daily" on public.wrap_daily;
create policy "see circle daily" on public.wrap_daily for select using (circle_id = public.my_circle());
drop policy if exists "post my daily" on public.wrap_daily;
create policy "post my daily" on public.wrap_daily for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "improve my daily" on public.wrap_daily;
create policy "improve my daily" on public.wrap_daily for update using (user_id = auth.uid()) with check (user_id = auth.uid() and circle_id = public.my_circle());
