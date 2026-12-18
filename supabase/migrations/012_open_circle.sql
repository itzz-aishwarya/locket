-- Decision 110: no invite link needed. Anyone who makes an avatar joins the circle (there is only one).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this file → Run. Safe to run again.
-- (Invite links still work: join_circle is unchanged. The app calls create_circle when it has no link.)
create or replace function public.create_circle(p_name text, p_look jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare c public.circles;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    return (select invite_code from public.circles where id = public.my_circle());
  end if;
  select * into c from public.circles order by created_at limit 1;
  if c.id is null then
    insert into public.circles (owner) values (auth.uid()) returning * into c; -- the very first player starts it
  end if;
  insert into public.members (user_id, circle_id, name, look) values (auth.uid(), c.id, p_name, p_look);
  return c.invite_code;
end $$;

grant execute on function public.create_circle(text, jsonb) to authenticated;
