-- Locket V2: private chats, photos in chat, and the polaroid board (decisions 62, 63).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.

-- ---------- chat: private messages and photos ----------
alter table public.messages add column if not exists to_user uuid references auth.users (id) on delete cascade; -- null = the group chat
alter table public.messages add column if not exists photo text;                                                   -- a path in the photos bucket
alter table public.messages drop constraint if exists messages_text_check;
alter table public.messages add constraint messages_text_check check (char_length(text) <= 300 and (char_length(text) >= 1 or photo is not null));
create index if not exists messages_private on public.messages (circle_id, to_user, created_at desc);

-- Can I see this message? The group chat: everyone in the circle. A private chat: only its two people.
create or replace function public.can_see_message(m_user uuid, m_to uuid, m_circle uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select m_circle = public.my_circle() and (m_to is null or m_to = auth.uid() or m_user = auth.uid())
$$;
grant execute on function public.can_see_message(uuid, uuid, uuid) to authenticated;

drop policy if exists "read circle chat" on public.messages;
create policy "read circle chat" on public.messages for select using (public.can_see_message(user_id, to_user, circle_id));
drop policy if exists "post to circle chat" on public.messages;
create policy "post to circle chat" on public.messages for insert with check (
  user_id = auth.uid() and circle_id = public.my_circle()
  and (to_user is null or to_user in (select m.user_id from public.members m where m.circle_id = public.my_circle() and m.user_id <> auth.uid()))
);

-- Reactions follow the message they belong to.
drop policy if exists "read circle reactions" on public.reactions;
create policy "read circle reactions" on public.reactions for select using (
  exists (select 1 from public.messages m where m.id = message_id and public.can_see_message(m.user_id, m.to_user, m.circle_id))
);
drop policy if exists "react" on public.reactions;
create policy "react" on public.reactions for insert with check (
  user_id = auth.uid() and circle_id = public.my_circle()
  and exists (select 1 from public.messages m where m.id = message_id and public.can_see_message(m.user_id, m.to_user, m.circle_id))
);

-- ---------- polaroids (the Heartbeat board) ----------
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  photo text not null,
  caption text not null default '' check (char_length(caption) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists posts_circle_time on public.posts (circle_id, created_at desc);
create table if not exists public.post_reactions (
  post_id bigint not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('heart', 'star', 'laugh', 'flower')),
  circle_id uuid not null references public.circles (id) on delete cascade,
  primary key (post_id, user_id, kind)
);
alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
drop policy if exists "see circle posts" on public.posts;
create policy "see circle posts" on public.posts for select using (circle_id = public.my_circle());
drop policy if exists "post a polaroid" on public.posts;
create policy "post a polaroid" on public.posts for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "delete my polaroid" on public.posts;
create policy "delete my polaroid" on public.posts for delete using (user_id = auth.uid());
drop policy if exists "see post reactions" on public.post_reactions;
create policy "see post reactions" on public.post_reactions for select using (circle_id = public.my_circle());
drop policy if exists "react to a post" on public.post_reactions;
create policy "react to a post" on public.post_reactions for insert with check (user_id = auth.uid() and circle_id = public.my_circle());
drop policy if exists "unreact to a post" on public.post_reactions;
create policy "unreact to a post" on public.post_reactions for delete using (user_id = auth.uid());

-- ---------- photos: a private bucket, readable only inside the circle ----------
-- Paths: <circle>/<user>/<file>.jpg for polaroids and the group chat; <circle>/dm/<a>_<b>/<file>.jpg for a private chat
-- (a and b are the two people's ids, smaller first), readable only by those two.
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
drop policy if exists "circle reads photos" on storage.objects;
create policy "circle reads photos" on storage.objects for select to authenticated using (
  bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_circle()::text
  and ((storage.foldername(name))[2] <> 'dm' or position(auth.uid()::text in (storage.foldername(name))[3]) > 0)
);
drop policy if exists "members add photos" on storage.objects;
create policy "members add photos" on storage.objects for insert to authenticated with check (
  bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_circle()::text
  and ((storage.foldername(name))[2] = auth.uid()::text
       or ((storage.foldername(name))[2] = 'dm' and position(auth.uid()::text in (storage.foldername(name))[3]) > 0))
);
drop policy if exists "owners remove photos" on storage.objects;
create policy "owners remove photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and owner = auth.uid());

-- ---------- live updates ----------
do $$ begin alter publication supabase_realtime add table public.posts; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.post_reactions; exception when duplicate_object then null; end $$;
alter table public.post_reactions replica identity full;
