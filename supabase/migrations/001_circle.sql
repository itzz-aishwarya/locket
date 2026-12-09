-- Locket: one private circle of friends (decisions 1, 2, 21).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run.
-- Everyone signs in with an anonymous Supabase account (Authentication → Sign In / Providers → Anonymous: ON).
-- Row-level security keeps every row visible only to members of the same circle.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.circles (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 14),
  look jsonb not null,
  joined_at timestamptz not null default now()
);
create index if not exists members_circle on public.members (circle_id);

-- The whole garden as one JSON document (coins, plots, seeds, basket, gift, this week's totals).
create table if not exists public.gardens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists gardens_circle on public.gardens (circle_id);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 80),
  created_at timestamptz not null default now()
);
create index if not exists messages_circle_time on public.messages (circle_id, created_at desc);

create table if not exists public.reactions (
  message_id bigint not null references public.messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('heart', 'star', 'laugh', 'flower')),
  circle_id uuid not null references public.circles (id) on delete cascade,
  primary key (message_id, user_id, kind)
);

-- ---------- helpers ----------
-- The caller's circle (null if they have not joined one yet). security definer so policies can use it without recursion.
create or replace function public.my_circle() returns uuid
language sql stable security definer set search_path = public as $$
  select circle_id from public.members where user_id = auth.uid()
$$;

-- First player: creates the circle and becomes its owner. Returns the invite code.
create or replace function public.create_circle(p_name text, p_look jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare c public.circles;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    return (select invite_code from public.circles where id = public.my_circle());
  end if;
  insert into public.circles (owner) values (auth.uid()) returning * into c;
  insert into public.members (user_id, circle_id, name, look) values (auth.uid(), c.id, p_name, p_look);
  return c.invite_code;
end $$;

-- Friends: join with the owner's invite code (a circle holds up to 6 people, decision 4).
create or replace function public.join_circle(p_code text, p_name text, p_look jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into cid from public.circles where invite_code = p_code;
  if cid is null then raise exception 'invite not found'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then return public.my_circle(); end if;
  if (select count(*) from public.members where circle_id = cid) >= 6 then raise exception 'circle is full'; end if;
  insert into public.members (user_id, circle_id, name, look) values (auth.uid(), cid, p_name, p_look);
  return cid;
end $$;

grant execute on function public.my_circle() to authenticated;
grant execute on function public.create_circle(text, jsonb) to authenticated;
grant execute on function public.join_circle(text, text, jsonb) to authenticated;

-- ---------- row-level security ----------
alter table public.circles enable row level security;
alter table public.members enable row level security;
alter table public.gardens enable row level security;
alter table public.messages enable row level security;
alter table public.reactions enable row level security;

drop policy if exists "see my circle" on public.circles;
create policy "see my circle" on public.circles for select using (id = public.my_circle());

drop policy if exists "see circle members" on public.members;
create policy "see circle members" on public.members for select using (circle_id = public.my_circle());
drop policy if exists "edit my profile" on public.members;
create policy "edit my profile" on public.members for update using (user_id = auth.uid()) with check (user_id = auth.uid() and circle_id = public.my_circle());

drop policy if exists "see circle gardens" on public.gardens;
create policy "see circle gardens" on public.gardens for select using (circle_id = public.my_circle());
drop policy if exists "save my garden" on public.gardens;
create policy "save my garden" on public.gardens for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "update my garden" on public.gardens;
create policy "update my garden" on public.gardens for update using (user_id = auth.uid()) with check (user_id = auth.uid() and circle_id = public.my_circle());

drop policy if exists "read circle chat" on public.messages;
create policy "read circle chat" on public.messages for select using (circle_id = public.my_circle());
drop policy if exists "post to circle chat" on public.messages;
create policy "post to circle chat" on public.messages for insert with check (user_id = auth.uid() and circle_id = public.my_circle());

drop policy if exists "read circle reactions" on public.reactions;
create policy "read circle reactions" on public.reactions for select using (circle_id = public.my_circle());
drop policy if exists "react" on public.reactions;
create policy "react" on public.reactions for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "unreact" on public.reactions;
create policy "unreact" on public.reactions for delete using (user_id = auth.uid());

-- ---------- live chat ----------
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.reactions;
exception when duplicate_object then null; end $$;
alter table public.reactions replica identity full;
