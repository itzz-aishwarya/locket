-- Locket M7: one circle only, moving to a new phone, and plant-ready alerts.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.

-- ---------- one circle only (decision 1) ----------
-- The first player starts the circle. After that, joining needs the owner's invite link.
create or replace function public.create_circle(p_name text, p_look jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare c public.circles;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    return (select invite_code from public.circles where id = public.my_circle());
  end if;
  if exists (select 1 from public.circles) then raise exception 'invite needed'; end if;
  insert into public.circles (owner) values (auth.uid()) returning * into c;
  insert into public.members (user_id, circle_id, name, look) values (auth.uid(), c.id, p_name, p_look);
  return c.invite_code;
end $$;

-- ---------- moving to a new phone ----------
-- Your old phone makes a short code; the new phone enters it and takes over your place, garden and chat.
create table if not exists public.transfers (
  code text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);
alter table public.transfers enable row level security; -- no policies: only the functions below touch it

create or replace function public.make_transfer_code() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if public.my_circle() is null then raise exception 'not in a circle'; end if;
  delete from public.transfers where user_id = auth.uid() or expires_at < now();
  -- 8 letters and digits, without look-alikes (0/O, 1/I/L).
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 31), 1), '')
    into c from (select gen_random_bytes(8) as b) r, generate_series(0, 7) i;
  insert into public.transfers (code, user_id, expires_at) values (c, auth.uid(), now() + interval '1 day');
  return c;
end $$;

create or replace function public.claim_transfer(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare old uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select user_id into old from public.transfers where code = upper(trim(p_code)) and expires_at > now();
  if old is null then raise exception 'code not found'; end if;
  delete from public.transfers where code = upper(trim(p_code));
  if old = auth.uid() then return public.my_circle(); end if;
  -- Anything this new phone made on its own gives way to the old account.
  delete from public.circles where owner = auth.uid() and not exists (select 1 from public.members m where m.circle_id = circles.id and m.user_id <> auth.uid());
  delete from public.members where user_id = auth.uid();
  delete from public.gardens where user_id = auth.uid();
  delete from public.push_subs where user_id = auth.uid();
  update public.members set user_id = auth.uid() where user_id = old;
  update public.gardens set user_id = auth.uid() where user_id = old;
  update public.circles set owner = auth.uid() where owner = old;
  update public.messages set user_id = auth.uid() where user_id = old;
  update public.reactions set user_id = auth.uid() where user_id = old;
  update public.push_subs set user_id = auth.uid() where user_id = old;
  return public.my_circle();
end $$;

-- ---------- plant-ready alerts ----------
-- Each phone that allows notifications stores its push address and when its next crop is ready.
-- The "notify" Edge Function runs every 5 minutes and sends one notification per ready time.
create table if not exists public.push_subs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  subscription jsonb not null,
  next_ready timestamptz,
  notified_for timestamptz
);
alter table public.push_subs enable row level security;
drop policy if exists "my push" on public.push_subs;
create policy "my push" on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant execute on function public.make_transfer_code() to authenticated;
grant execute on function public.claim_transfer(text) to authenticated;

-- Run the "notify" Edge Function every 5 minutes (deploy it first: supabase/functions/notify/index.ts).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('locket-notify', '*/5 * * * *',
  $$ select net.http_post(url := 'https://dkkkvxtqpcfdgafsytht.supabase.co/functions/v1/notify', body := '{}'::jsonb) $$);
