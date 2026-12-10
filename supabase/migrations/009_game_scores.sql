-- Scores for the small games (Pastel Match, Catch the Petals, Memory Locket…): each player's best per game per period
-- (a day like '2026-12-10', a week like 'w2026-12-07', or 'all'), shown on each game's circle leaderboard.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
create table if not exists public.game_scores (
  user_id uuid not null references auth.users (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,
  game text not null check (char_length(game) <= 24),
  period text not null check (char_length(period) <= 16),
  score int not null check (score >= 0 and score < 100000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, game, period)
);
create index if not exists game_scores_board on public.game_scores (circle_id, game, period);
alter table public.game_scores enable row level security;
drop policy if exists "see circle scores" on public.game_scores;
create policy "see circle scores" on public.game_scores for select using (circle_id = public.my_circle());
drop policy if exists "post my score" on public.game_scores;
create policy "post my score" on public.game_scores for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "improve my score" on public.game_scores;
create policy "improve my score" on public.game_scores for update using (user_id = auth.uid()) with check (user_id = auth.uid() and circle_id = public.my_circle());
